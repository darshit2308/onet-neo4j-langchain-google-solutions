from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limit
from models.user import UserProfileUpdateRequest, UserResponse


router = APIRouter()


@router.get("/me", dependencies=[Depends(rate_limit(60, 60))])
async def get_me(user=Depends(get_current_user)):
    return {"user": UserResponse(**user)}


@router.patch("/profile", dependencies=[Depends(rate_limit(30, 60))])
async def update_profile(
    payload: UserProfileUpdateRequest,
    request: Request,
    user=Depends(get_current_user),
):
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name
    if payload.preferences is not None:
        updates["preferences"] = payload.preferences.model_dump()

    updated_user = await request.app.state.mongo_service.update_user(user["id"], updates)
    return {"user": UserResponse(**updated_user)}


@router.delete("/conversations", dependencies=[Depends(rate_limit(10, 60))])
async def delete_all_conversations(request: Request, user=Depends(get_current_user)):
    await request.app.state.mongo_service.delete_all_conversations_for_user(user["id"])
    return {"success": True}
