from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token
from jose import JWTError, jwt
import bcrypt

from config import Settings
from services.mongo_service import MongoService
from services.redis_service import RedisService


class AuthService:
    def __init__(self, settings: Settings, mongo: MongoService, redis: RedisService) -> None:
        self.settings = settings
        self.mongo = mongo
        self.redis = redis

    def hash_password(self, password: str) -> str:
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

    def verify_password(self, password: str, hashed_password: str | None) -> bool:
        if not hashed_password:
            return False
        try:
            return bcrypt.checkpw(password.encode('utf-8'), hashed_password.encode('utf-8'))
        except ValueError:
            return False

    def _base_payload(self, user: dict[str, Any], jti: str) -> dict[str, Any]:
        return {
            "sub": user["id"],
            "email": user["email"],
            "jti": jti,
        }

    def _encode_token(
        self,
        payload: dict[str, Any],
        *,
        expires_delta: timedelta,
        token_type: str,
    ) -> str:
        issued_at = datetime.now(timezone.utc)
        to_encode = {
            **payload,
            "type": token_type,
            "iat": int(issued_at.timestamp()),
            "exp": int((issued_at + expires_delta).timestamp()),
        }
        return jwt.encode(
            to_encode,
            self.settings.jwt_secret,
            algorithm=self.settings.jwt_algorithm,
        )

    async def issue_tokens(self, user: dict[str, Any]) -> dict[str, str]:
        jti = uuid4().hex
        base_payload = self._base_payload(user, jti)
        access_token = self._encode_token(
            base_payload,
            expires_delta=timedelta(minutes=self.settings.access_token_expire_minutes),
            token_type="access",
        )
        refresh_token = self._encode_token(
            base_payload,
            expires_delta=timedelta(days=self.settings.refresh_token_expire_days),
            token_type="refresh",
        )
        ttl_seconds = self.settings.refresh_token_expire_days * 24 * 60 * 60
        await self.redis.store_session(
            user["id"],
            jti,
            {"email": user["email"], "created_at": datetime.now(timezone.utc).isoformat()},
            ttl_seconds=ttl_seconds,
        )
        return {"access_token": access_token, "refresh_token": refresh_token}

    async def verify_token(self, token: str, *, expected_type: str) -> dict[str, Any]:
        try:
            payload = jwt.decode(
                token,
                self.settings.jwt_secret,
                algorithms=[self.settings.jwt_algorithm],
            )
        except JWTError as exc:
            raise ValueError("Invalid or expired token.") from exc

        if payload.get("type") != expected_type:
            raise ValueError("Invalid token type.")

        session = await self.redis.get_session(payload["sub"], payload["jti"])
        if session is None:
            raise ValueError("Session expired or revoked.")

        return payload

    async def authenticate_user(self, email: str, password: str) -> dict[str, Any] | None:
        user = await self.mongo.get_user_by_email(email)
        if not user:
            return None
        if not self.verify_password(password, user.get("hashed_password")):
            return None
        return user

    async def invalidate_session(self, user_id: str, jti: str) -> None:
        await self.redis.delete_session(user_id, jti)

    async def refresh_access_token(self, refresh_token: str) -> str:
        payload = await self.verify_token(refresh_token, expected_type="refresh")
        user = await self.mongo.get_user_by_id(payload["sub"])
        if not user:
            raise ValueError("User not found.")
        new_access = self._encode_token(
            self._base_payload(user, payload["jti"]),
            expires_delta=timedelta(minutes=self.settings.access_token_expire_minutes),
            token_type="access",
        )
        return new_access

    async def verify_google_token(self, credential: str) -> dict[str, Any]:
        if not self.settings.google_client_id:
            raise ValueError("Google OAuth is not configured.")

        try:
            payload = google_id_token.verify_oauth2_token(
                credential,
                GoogleRequest(),
                self.settings.google_client_id,
            )
        except Exception as exc:
            raise ValueError("Invalid Google token.") from exc

        return {
            "email": payload["email"],
            "name": payload.get("name") or payload["email"].split("@")[0],
            "google_id": payload["sub"],
            "avatar_url": payload.get("picture"),
        }
