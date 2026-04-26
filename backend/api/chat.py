from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sse_starlette.sse import EventSourceResponse

from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limit
from models.conversation import MessageStatusResponse, StartChatRequest, StartChatResponse


router = APIRouter()


@router.post("/start", response_model=StartChatResponse, dependencies=[Depends(rate_limit(30, 60))])
async def start_chat(
    payload: StartChatRequest,
    request: Request,
    user=Depends(get_current_user),
):
    chat_service = request.app.state.chat_service
    try:
        result = await chat_service.start_chat(user, payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return StartChatResponse(**result)


@router.get("/stream/{message_id}", dependencies=[Depends(rate_limit(60, 60))])
async def stream_chat(
    message_id: str,
    request: Request,
    user=Depends(get_current_user),
):
    chat_service = request.app.state.chat_service
    try:
        job = chat_service.get_job(message_id, user["id"])
        if job is None:
            raise ValueError("Stream not found.")
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    async def event_generator():
        async for item in chat_service.consume_stream(message_id, user["id"]):
            if await request.is_disconnected():
                break
            if item.get("event") == "[DONE]":
                yield {"data": "[DONE]"}
                continue
            payload = dict(item)
            if payload.get("event") == "complete":
                payload["message_id"] = message_id
            yield {"data": json.dumps(payload)}

    return EventSourceResponse(event_generator())


@router.get("/message/{message_id}/status", response_model=MessageStatusResponse)
async def get_message_status(
    message_id: str,
    request: Request,
    user=Depends(get_current_user),
):
    chat_service = request.app.state.chat_service
    status_payload = await chat_service.get_message_status(user["id"], message_id)
    return MessageStatusResponse(**status_payload)
