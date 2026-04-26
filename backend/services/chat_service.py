from __future__ import annotations

import asyncio
import json
import os
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from langchain_google_genai import ChatGoogleGenerativeAI

from config import Settings
from pipeline.runner import NODE_ORDER, build_roadmap_payload, run_pipeline
from services.mongo_service import MongoService
from services.redis_service import RedisService
from services.storage_service import StorageService


@dataclass(slots=True)
class ChatJob:
    message_id: str
    conversation_id: str
    user_id: str
    queue: asyncio.Queue = field(default_factory=asyncio.Queue)
    task: asyncio.Task | None = None
    status: str = "pending"
    error: str | None = None
    message: dict[str, Any] | None = None
    roadmap: dict[str, Any] | None = None


class ChatService:
    def __init__(
        self,
        settings: Settings,
        mongo: MongoService,
        redis: RedisService,
        storage: StorageService,
    ) -> None:
        self.settings = settings
        self.mongo = mongo
        self.redis = redis
        self.storage = storage
        self.jobs: dict[str, ChatJob] = {}
        self.titler = ChatGoogleGenerativeAI(
            model="gemma-3-27b-it",
            temperature=0.2,
            google_api_key=os.getenv("GOOGLE_API_KEY"),
        )

    async def start_chat(self, user: dict[str, Any], payload: dict[str, Any]) -> dict[str, str]:
        conversation_id = payload.get("conversation_id")
        current_role = payload.get("current_role") or (user.get("preferences") or {}).get("default_current_role")
        target_role = payload.get("target_role") or (user.get("preferences") or {}).get("default_target_role")
        resume_key = payload.get("resume_key") or (user.get("resume") or {}).get("file_key")
        message_text = payload["message"].strip()

        if conversation_id:
            conversation = await self.mongo.get_conversation(user["id"], conversation_id)
            if conversation is None:
                raise ValueError("Conversation not found.")
        else:
            conversation = await self.mongo.create_conversation(
                {
                    "user_id": user["id"],
                    "title": self._fallback_title(message_text),
                    "last_message_preview": message_text[:160],
                    "metadata": {
                        "current_role": current_role,
                        "target_role": target_role,
                        "resume_used": bool(resume_key),
                    },
                }
            )
            conversation_id = conversation["id"]

        await self.mongo.create_message(
            {
                "conversation_id": conversation_id,
                "user_id": user["id"],
                "role": "user",
                "content": message_text,
                "content_type": "text",
            }
        )

        await self.mongo.update_conversation(
            user["id"],
            conversation_id,
            {
                "updated_at": datetime.now(timezone.utc),
                "message_count": (conversation.get("message_count", 0) if conversation else 0) + 1,
                "last_message_preview": message_text[:160],
                "metadata": {
                    "current_role": current_role,
                    "target_role": target_role,
                    "resume_used": bool(resume_key),
                },
            },
        )

        message_id = str(ObjectId())
        job = ChatJob(message_id=message_id, conversation_id=conversation_id, user_id=user["id"])
        self.jobs[message_id] = job
        job.task = asyncio.create_task(
            self._run_job(
                job,
                user_id=user["id"],
                message_text=message_text,
                current_role=current_role,
                target_role=target_role,
                resume_key=resume_key,
                is_new_conversation=not payload.get("conversation_id"),
            )
        )
        return {"conversation_id": conversation_id, "message_id": message_id}

    def _fallback_title(self, message_text: str) -> str:
        cleaned = message_text.replace("\n", " ").strip()
        return cleaned[:60] + ("..." if len(cleaned) > 60 else "")

    async def _generate_title(self, first_message: str) -> str:
        prompt = (
            "Generate a concise 4-6 word conversation title for a career transition query. "
            "Return only the title.\n\n"
            f"User query: {first_message}"
        )
        try:
            response = await asyncio.to_thread(self.titler.invoke, prompt)
            title = response.content.strip().replace('"', "")
            return title[:80] if title else self._fallback_title(first_message)
        except Exception:
            return self._fallback_title(first_message)

    async def _replay_cached_response(self, job: ChatJob, cached_payload: dict[str, Any]) -> None:
        job.status = "streaming"
        for index, node_name in enumerate(NODE_ORDER, start=1):
            await job.queue.put({"event": "agent_start", "node": node_name, "index": index})
            await asyncio.sleep(0.02)
            await job.queue.put({"event": "agent_done", "node": node_name, "index": index})
        raw_markdown = cached_payload.get("roadmap", {}).get("raw_markdown", "")
        for chunk in raw_markdown.split(" "):
            token = chunk + " "
            await job.queue.put({"event": "token", "text": token, "index": NODE_ORDER.index("consultor") + 1})
            await asyncio.sleep(0.03)
        await job.queue.put({"event": "complete", "roadmap": cached_payload["roadmap"]})
        await job.queue.put({"event": "[DONE]"})

    def _build_error_payload(self, error: Exception) -> dict[str, Any]:
        message = str(error).lower()
        if "429" in message:
            raw = "AI is thinking harder than usual. Please try again in a moment."
        elif "neo4j" in message:
            raw = "Knowledge graph temporarily unavailable. Please retry shortly."
        else:
            raw = "Something went wrong while generating your roadmap. Please try again."

        return {
            "raw_markdown": raw,
            "executive_summary": raw,
            "skill_gap_analysis": {"current_role": None, "target_role": None, "gaps": [], "resume_skills": []},
            "market_intelligence": {"role": None, "summary": None, "links": []},
            "community_links": {"tips": [], "links": []},
            "videos": [],
            "courses": [],
            "portfolio_projects": [],
            "action_plan": {"30_days": [], "60_days": [], "90_days": []},
            "meta": {"current_role": None, "target_role": None, "intent": "error", "cached": False},
        }

    async def _persist_assistant_message(
        self,
        job: ChatJob,
        *,
        roadmap: dict[str, Any],
        agent_trace: list[dict[str, Any]],
        token_count: int,
    ) -> dict[str, Any]:
        content_type = "roadmap"
        raw = roadmap.get("raw_markdown", "")
        if raw in {
            "I can only help with career-related queries.",
            "Please tell me your current profession so I can guide the transition.",
        } or roadmap.get("meta", {}).get("intent") == "error":
            content_type = "text"

        content = json.dumps(roadmap) if content_type == "roadmap" else raw
        message = await self.mongo.create_message(
            {
                "id": job.message_id,
                "conversation_id": job.conversation_id,
                "user_id": job.user_id,
                "role": "assistant",
                "content": content,
                "content_type": content_type,
                "agent_trace": agent_trace,
                "tokens_used": token_count,
            }
        )
        preview = (roadmap.get("executive_summary") or raw or "Career roadmap ready.")[:160]
        conversation = await self.mongo.get_conversation(job.user_id, job.conversation_id)
        await self.mongo.update_conversation(
            job.user_id,
            job.conversation_id,
            {
                "message_count": (conversation.get("message_count", 0) if conversation else 1) + 1,
                "last_message_preview": preview,
            },
        )
        return message

    async def _run_job(
        self,
        job: ChatJob,
        *,
        user_id: str,
        message_text: str,
        current_role: str | None,
        target_role: str | None,
        resume_key: str | None,
        is_new_conversation: bool,
    ) -> None:
        cache_key = self.redis.build_query_cache_key(message_text, current_role, target_role)
        resume_bytes = await self.storage.download_file_bytes(resume_key) if resume_key else None

        try:
            cached_payload = await self.redis.get_cached_response(cache_key)
            if cached_payload:
                cached_payload["roadmap"]["meta"]["cached"] = True
                await self._replay_cached_response(job, cached_payload)
                message = await self._persist_assistant_message(
                    job,
                    roadmap=cached_payload["roadmap"],
                    agent_trace=cached_payload.get("agent_trace", []),
                    token_count=len(cached_payload["roadmap"].get("raw_markdown", "")),
                )
                if is_new_conversation:
                    title = await self._generate_title(message_text)
                    await self.mongo.update_conversation(job.user_id, job.conversation_id, {"title": title})
                job.message = message
                job.roadmap = cached_payload["roadmap"]
                job.status = "complete"
                return

            job.status = "streaming"
            result = await run_pipeline(
                user_message=message_text,
                current_role=current_role,
                target_role=target_role,
                resume_pdf_bytes=resume_bytes,
                sse_queue=job.queue,
            )
            roadmap = build_roadmap_payload(result.final_state)
            message = await self._persist_assistant_message(
                job,
                roadmap=roadmap,
                agent_trace=result.agent_trace,
                token_count=result.token_count,
            )
            await self.redis.set_cached_response(
                cache_key,
                {"roadmap": roadmap, "agent_trace": result.agent_trace},
                ttl_seconds=21600,
            )
            if is_new_conversation:
                title = await self._generate_title(message_text)
                await self.mongo.update_conversation(job.user_id, job.conversation_id, {"title": title})
            job.message = message
            job.roadmap = roadmap
            job.status = "complete"
        except Exception as exc:
            job.error = str(exc)
            job.status = "error"
            roadmap = self._build_error_payload(exc)
            await job.queue.put({"event": "complete", "roadmap": roadmap})
            await job.queue.put({"event": "[DONE]"})
            message = await self._persist_assistant_message(
                job,
                roadmap=roadmap,
                agent_trace=[],
                token_count=0,
            )
            job.message = message

    def get_job(self, message_id: str, user_id: str) -> ChatJob | None:
        job = self.jobs.get(message_id)
        if job and job.user_id == user_id:
            return job
        return None

    async def get_message_status(self, user_id: str, message_id: str) -> dict[str, Any]:
        job = self.get_job(message_id, user_id)
        if job is not None:
            return {
                "message_id": message_id,
                "status": job.status,
                "message": job.message,
                "error": job.error,
            }

        message = await self.mongo.get_message(user_id, message_id)
        return {
            "message_id": message_id,
            "status": "complete" if message else "error",
            "message": message,
            "error": None if message else "Message not found.",
        }

    async def consume_stream(self, message_id: str, user_id: str):
        job = self.get_job(message_id, user_id)
        if job is None:
            raise ValueError("Stream not found.")

        while True:
            item = await job.queue.get()
            yield item
            if item.get("event") == "[DONE]":
                break
