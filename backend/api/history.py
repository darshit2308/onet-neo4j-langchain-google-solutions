from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limit
from models.conversation import (
    ConversationDetailResponse,
    HistoryResponse,
    RenameConversationRequest,
    UpdateRoadmapProgressRequest,
)


router = APIRouter()


@router.get("", response_model=HistoryResponse, dependencies=[Depends(rate_limit(60, 60))])
async def list_history(
    request: Request,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    user=Depends(get_current_user),
):
    mongo_service = request.app.state.mongo_service
    conversations, total = await mongo_service.list_conversations(user["id"], page=page, limit=limit)
    return HistoryResponse(conversations=conversations, total=total, page=page)


@router.get("/{conversation_id}", response_model=ConversationDetailResponse, dependencies=[Depends(rate_limit(60, 60))])
async def get_conversation(
    conversation_id: str,
    request: Request,
    user=Depends(get_current_user),
):
    mongo_service = request.app.state.mongo_service
    conversation = await mongo_service.get_conversation(user["id"], conversation_id)
    if conversation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    messages = await mongo_service.list_messages(user["id"], conversation_id)
    return ConversationDetailResponse(conversation=conversation, messages=messages)


@router.delete("/{conversation_id}", dependencies=[Depends(rate_limit(30, 60))])
async def delete_conversation(
    conversation_id: str,
    request: Request,
    user=Depends(get_current_user),
):
    mongo_service = request.app.state.mongo_service
    await mongo_service.delete_conversation(user["id"], conversation_id)
    return {"success": True}


@router.patch("/{conversation_id}/title", dependencies=[Depends(rate_limit(30, 60))])
async def rename_conversation(
    conversation_id: str,
    payload: RenameConversationRequest,
    request: Request,
    user=Depends(get_current_user),
):
    mongo_service = request.app.state.mongo_service
    conversation = await mongo_service.update_conversation(
        user["id"],
        conversation_id,
        {"title": payload.title},
    )
    if conversation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return {"conversation": conversation}


@router.patch("/{conversation_id}/messages/{message_id}/roadmap", dependencies=[Depends(rate_limit(60, 60))])
async def update_roadmap_progress(
    conversation_id: str,
    message_id: str,
    payload: UpdateRoadmapProgressRequest,
    request: Request,
    user=Depends(get_current_user),
):
    mongo_service = request.app.state.mongo_service
    conversation = await mongo_service.get_conversation(user["id"], conversation_id)
    if conversation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    message = await mongo_service.get_message(user["id"], message_id)
    if message is None or message["conversation_id"] != conversation_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")

    if message["content_type"] != "roadmap":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message is not a roadmap.")

    import json

    content = json.loads(message["content"])
    content["action_plan"] = payload.action_plan
    updated = await mongo_service.update_message(
        user["id"],
        message_id,
        {"content": json.dumps(content)},
    )
    return {"message": updated}
