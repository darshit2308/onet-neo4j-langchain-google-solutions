from __future__ import annotations

import asyncio
import os
import re
import sys
import tempfile
import time
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any


ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.agent2.orchestrator import carrer_forge_app


NODE_ORDER = [
    "parser",
    "role_extractor",
    "gatekeeper",
    "locator",
    "connector",
    "supervisor",
    "pathfinder",
    "market_researcher",
    "social_scout",
    "media_expert",
    "academic_advisor",
    "project_architect",
    "data_aggregator",
    "consultor",
    "critic",
]


@dataclass(slots=True)
class PipelineRunResult:
    final_state: dict[str, Any]
    agent_trace: list[dict[str, Any]]
    token_count: int


def _chunk_text(text: str) -> list[str]:
    if not text:
        return []
    return re.findall(r"\S+|\s+", text)


def _extract_section(text: str, labels: list[str]) -> str:
    if not text:
        return ""

    pattern = "|".join(re.escape(label) for label in labels)
    regex = re.compile(
        rf"(?is)(?:^|\n)#+\s*(?:{pattern})\s*(.*?)(?=\n#+\s+\w|\Z)"
    )
    match = regex.search(text)
    if match:
        return match.group(1).strip()

    for label in labels:
        idx = text.lower().find(label.lower())
        if idx >= 0:
            snippet = text[idx + len(label):].strip(" :\n")
            return snippet.split("\n\n", 1)[0].strip()

    return ""


def _extract_action_plan(markdown: str) -> dict[str, list[dict[str, Any]]]:
    sections = {"30_days": [], "60_days": [], "90_days": []}
    if not markdown:
        return sections

    current_key: str | None = None
    for raw_line in markdown.splitlines():
        line = raw_line.strip()
        lower = line.lower()
        if "30" in lower and "day" in lower:
            current_key = "30_days"
            continue
        if "60" in lower and "day" in lower:
            current_key = "60_days"
            continue
        if "90" in lower and "day" in lower:
            current_key = "90_days"
            continue
        if current_key and line.startswith(("-", "*")):
            label = line[1:].strip()
            if label:
                sections[current_key].append(
                    {"id": uuid.uuid4().hex[:8], "label": label, "checked": False}
                )
    return sections


def _build_default_action_plan(final_state: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    target_role = final_state.get("target_role") or "your target role"
    first_course = ((final_state.get("academic_data") or {}).get("courses") or [{}])[0]
    first_project = ((final_state.get("project_data") or {}).get("projects") or [{}])[0]
    top_gap = ((final_state.get("graph_gap_data") or {}).get("gaps") or [{}])[0]

    def item(label: str) -> dict[str, Any]:
        return {"id": uuid.uuid4().hex[:8], "label": label, "checked": False}

    return {
        "30_days": [
            item(f"Clarify the move into {target_role} and define a weekly study cadence."),
            item(f"Start learning {first_course.get('title', 'the highest-priority course')} and capture notes."),
            item(f"Assess your biggest skill gap: {top_gap.get('skill', 'core domain knowledge')}."),
        ],
        "60_days": [
            item("Build a public learning log or portfolio page documenting progress."),
            item(f"Prototype {first_project.get('title', 'a portfolio project')} with a clear brief and outcome."),
            item("Reach out to practitioners in the target role for feedback and calibration."),
        ],
        "90_days": [
            item("Polish portfolio artifacts and convert them into resume bullet points."),
            item("Start tailored applications and practice transition storytelling for interviews."),
            item("Review progress, close remaining gaps, and iterate on your roadmap."),
        ],
    }


def build_roadmap_payload(final_state: dict[str, Any]) -> dict[str, Any]:
    raw_markdown = final_state.get("final_response") or ""
    graph_gap_data = final_state.get("graph_gap_data") or {}
    market_data = final_state.get("market_research_data") or {}
    social_data = final_state.get("social_data") or {}
    media_data = final_state.get("media_data") or {}
    academic_data = final_state.get("academic_data") or {}
    project_data = final_state.get("project_data") or {}

    executive_summary = _extract_section(raw_markdown, ["Executive Summary", "Summary"])
    if not executive_summary:
        executive_summary = raw_markdown.split("\n\n", 1)[0].strip()

    action_plan = _extract_action_plan(raw_markdown)
    if not any(action_plan.values()):
        action_plan = _build_default_action_plan(final_state)

    return {
        "raw_markdown": raw_markdown,
        "executive_summary": executive_summary,
        "skill_gap_analysis": {
            "current_role": graph_gap_data.get("current_role") or final_state.get("current_role"),
            "target_role": graph_gap_data.get("target_role") or final_state.get("target_role"),
            "gaps": graph_gap_data.get("gaps", []),
            "resume_skills": final_state.get("resume_skills", []),
        },
        "market_intelligence": {
            "role": market_data.get("role"),
            "summary": market_data.get("summary"),
            "links": market_data.get("links", []),
        },
        "community_links": {
            "tips": social_data.get("tips", []),
            "links": social_data.get("links", []),
        },
        "videos": media_data.get("videos", []),
        "courses": academic_data.get("courses", []),
        "portfolio_projects": project_data.get("projects", []),
        "action_plan": action_plan,
        "meta": {
            "current_role": final_state.get("current_role"),
            "target_role": final_state.get("target_role"),
            "intent": final_state.get("intent"),
            "cached": False,
        },
    }


def _build_initial_state(
    *,
    user_message: str,
    current_role: str | None,
    target_role: str | None,
    resume_path: str | None,
) -> dict[str, Any]:
    return {
        "user_query": user_message,
        "resume_path": resume_path,
        "current_role": current_role,
        "target_role": target_role,
        "retry_count": 0,
    }


def _extract_token_text(event: dict[str, Any]) -> str:
    data = event.get("data") or {}
    chunk = data.get("chunk")
    if chunk is None:
        return ""
    content = getattr(chunk, "content", "")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, dict):
                text = item.get("text")
                if text:
                    parts.append(str(text))
            else:
                text = getattr(item, "text", None)
                if text:
                    parts.append(str(text))
        return "".join(parts)
    return ""


async def run_pipeline(
    *,
    user_message: str,
    current_role: str | None,
    target_role: str | None,
    resume_pdf_bytes: bytes | None,
    sse_queue: asyncio.Queue,
) -> PipelineRunResult:
    temp_resume_path: str | None = None
    final_state: dict[str, Any] = {}
    started_at: dict[str, float] = {}
    traces: dict[str, dict[str, Any]] = {}
    token_count = 0
    saw_live_tokens = False
    config = {"configurable": {"thread_id": uuid.uuid4().hex}}

    try:
        if resume_pdf_bytes:
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as handle:
                handle.write(resume_pdf_bytes)
                temp_resume_path = handle.name

        initial_state = _build_initial_state(
            user_message=user_message,
            current_role=current_role,
            target_role=target_role,
            resume_path=temp_resume_path,
        )

        async for event in carrer_forge_app.astream_events(initial_state, config=config, version="v2"):
            event_type = event.get("event")
            metadata = event.get("metadata") or {}
            node_name = (
                metadata.get("langgraph_node")
                or metadata.get("name")
                or event.get("name")
            )
            if node_name not in NODE_ORDER:
                continue

            node_index = NODE_ORDER.index(node_name) + 1

            if event_type == "on_chain_start":
                started_at[node_name] = time.perf_counter()
                traces[node_name] = {
                    "node_name": node_name,
                    "status": "running",
                    "duration_ms": 0,
                }
                await sse_queue.put({"event": "agent_start", "node": node_name, "index": node_index})
                continue

            if event_type in {"on_chat_model_stream", "on_llm_stream"} and node_name == "consultor":
                token_text = _extract_token_text(event)
                if token_text:
                    saw_live_tokens = True
                    token_count += len(token_text)
                    await sse_queue.put({"event": "token", "text": token_text, "index": node_index})
                continue

            if event_type == "on_chain_end":
                elapsed = int((time.perf_counter() - started_at.get(node_name, time.perf_counter())) * 1000)
                traces[node_name] = {
                    "node_name": node_name,
                    "status": "done",
                    "duration_ms": max(elapsed, 0),
                }
                await sse_queue.put({"event": "agent_done", "node": node_name, "index": node_index})

                output = (event.get("data") or {}).get("output")
                if isinstance(output, dict):
                    final_state.update(output)

        roadmap = build_roadmap_payload(final_state)
        if not saw_live_tokens and roadmap.get("raw_markdown"):
            for chunk in _chunk_text(roadmap["raw_markdown"]):
                token_count += len(chunk)
                await sse_queue.put({"event": "token", "text": chunk, "index": NODE_ORDER.index("consultor") + 1})
                await asyncio.sleep(0.015)

        await sse_queue.put({"event": "complete", "roadmap": roadmap})
        await sse_queue.put({"event": "[DONE]"})
        return PipelineRunResult(
            final_state=final_state,
            agent_trace=[traces[name] for name in NODE_ORDER if name in traces],
            token_count=token_count,
        )
    finally:
        if temp_resume_path and os.path.exists(temp_resume_path):
            os.unlink(temp_resume_path)
