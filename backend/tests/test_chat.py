from __future__ import annotations

import asyncio

import pytest

from .conftest import register_and_login


class FakeJob:
    def __init__(self, user_id: str) -> None:
        self.user_id = user_id
        self.queue = asyncio.Queue()
        self.status = "pending"
        self.message = None
        self.error = None


class FakeChatService:
    def __init__(self, user_id: str) -> None:
        self.user_id = user_id
        self.job = FakeJob(user_id)

    async def start_chat(self, user, payload):
        self.job.status = "streaming"
        await self.job.queue.put({"event": "agent_start", "node": "parser", "index": 1})
        await self.job.queue.put({"event": "agent_done", "node": "parser", "index": 1})
        await self.job.queue.put({"event": "token", "text": "Hello", "index": 14})
        await self.job.queue.put(
            {
                "event": "complete",
                "roadmap": {
                    "raw_markdown": "Hello",
                    "executive_summary": "Hello",
                    "skill_gap_analysis": {"gaps": [], "resume_skills": []},
                    "market_intelligence": {"links": []},
                    "community_links": {"tips": [], "links": []},
                    "videos": [],
                    "courses": [],
                    "portfolio_projects": [],
                    "action_plan": {"30_days": [], "60_days": [], "90_days": []},
                    "meta": {"intent": "transition", "cached": False}
                }
            }
        )
        await self.job.queue.put({"event": "[DONE]"})
        return {"conversation_id": "conv-123", "message_id": "msg-123"}

    def get_job(self, message_id: str, user_id: str):
        return self.job if message_id == "msg-123" and user_id == self.user_id else None

    async def consume_stream(self, message_id: str, user_id: str):
        while True:
            item = await self.job.queue.get()
            yield item
            if item["event"] == "[DONE]":
                break

    async def get_message_status(self, user_id: str, message_id: str):
        return {"message_id": message_id, "status": "complete", "message": None, "error": None}


@pytest.mark.asyncio
async def test_chat_start_and_stream(client, app):
    access_token, user = await register_and_login(client)
    app.state.chat_service = FakeChatService(user["id"])

    start_response = await client.post(
        "/api/v1/chat/start",
        json={
            "conversation_id": None,
            "message": "Help me switch careers",
            "current_role": "teacher",
            "target_role": "data analyst",
            "resume_key": None
        },
        headers={"Authorization": f"Bearer {access_token}"},
    )

    assert start_response.status_code == 200
    assert start_response.json()["message_id"] == "msg-123"

    async with client.stream(
        "GET",
        "/api/v1/chat/stream/msg-123",
        headers={"Authorization": f"Bearer {access_token}"},
    ) as response:
        body = await response.aread()

    text = body.decode()
    assert '"event": "agent_start"' in text
    assert '"event": "token"' in text
    assert "[DONE]" in text
