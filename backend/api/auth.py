from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limit
from models.user import (
    AccessTokenResponse,
    AuthResponse,
    GoogleAuthRequest,
    LoginRequest,
    RefreshTokenRequest,
    RegisterRequest,
)


router = APIRouter()


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    response.set_cookie(
        key="careerforge_refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, dependencies=[Depends(rate_limit(10, 60))])
async def register(payload: RegisterRequest, request: Request, response: Response):
    mongo_service = request.app.state.mongo_service
    auth_service = request.app.state.auth_service

    existing = await mongo_service.get_user_by_email(payload.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    user = await mongo_service.create_user(
        {
            "email": payload.email,
            "name": payload.name,
            "hashed_password": auth_service.hash_password(payload.password),
            "auth_provider": "email",
        }
    )
    tokens = await auth_service.issue_tokens(user)
    _set_refresh_cookie(response, tokens["refresh_token"])
    return AuthResponse(user=user, **tokens)


@router.post("/login", response_model=AuthResponse, dependencies=[Depends(rate_limit(20, 60))])
async def login(payload: LoginRequest, request: Request, response: Response):
    auth_service = request.app.state.auth_service
    user = await auth_service.authenticate_user(payload.email, payload.password)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")

    tokens = await auth_service.issue_tokens(user)
    _set_refresh_cookie(response, tokens["refresh_token"])
    return AuthResponse(user=user, **tokens)


@router.post("/google", response_model=AuthResponse, dependencies=[Depends(rate_limit(20, 60))])
async def google_auth(payload: GoogleAuthRequest, request: Request, response: Response):
    auth_service = request.app.state.auth_service
    mongo_service = request.app.state.mongo_service

    google_user = await auth_service.verify_google_token(payload.id_token)
    user = await mongo_service.get_user_by_google_id(google_user["google_id"])
    if user is None:
        user = await mongo_service.get_user_by_email(google_user["email"])

    if user is None:
        user = await mongo_service.create_user(
            {
                "email": google_user["email"],
                "name": google_user["name"],
                "google_id": google_user["google_id"],
                "avatar_url": google_user.get("avatar_url"),
                "auth_provider": "google",
                "hashed_password": None,
            }
        )
    else:
        user = await mongo_service.update_user(
            user["id"],
            {
                "google_id": google_user["google_id"],
                "avatar_url": google_user.get("avatar_url"),
                "auth_provider": "google",
            },
        )

    tokens = await auth_service.issue_tokens(user)
    _set_refresh_cookie(response, tokens["refresh_token"])
    return AuthResponse(user=user, **tokens)


@router.post("/refresh", response_model=AccessTokenResponse, dependencies=[Depends(rate_limit(40, 60))])
async def refresh_token(payload: RefreshTokenRequest, request: Request, response: Response):
    auth_service = request.app.state.auth_service
    refresh_token = payload.refresh_token or request.cookies.get("careerforge_refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh token.")

    try:
        access_token = await auth_service.refresh_access_token(refresh_token)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc

    return AccessTokenResponse(access_token=access_token)


@router.post("/logout", dependencies=[Depends(rate_limit(60, 60))])
async def logout(request: Request, response: Response, user=Depends(get_current_user)):
    auth_service = request.app.state.auth_service
    payload = request.state.auth_payload
    await auth_service.invalidate_session(user["id"], payload["jti"])
    response.delete_cookie("careerforge_refresh_token", path="/")
    return {"success": True}
