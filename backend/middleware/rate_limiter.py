from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status

from middleware.auth_middleware import get_optional_user


def rate_limit(max_requests: int = 60, window_seconds: int = 60):
    async def dependency(request: Request, user=Depends(get_optional_user)) -> None:
        redis_service = request.app.state.redis_service
        identifier = user["id"] if user else (request.client.host if request.client else "anonymous")
        allowed, remaining = await redis_service.check_rate_limit(
            identifier,
            limit=max_requests,
            window_seconds=window_seconds,
        )
        request.state.rate_limit_remaining = remaining
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please try again shortly.",
            )

    return dependency
