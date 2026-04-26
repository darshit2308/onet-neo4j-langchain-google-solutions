from __future__ import annotations

import json
import time
from dataclasses import dataclass
from hashlib import sha256
from typing import Any

import redis.asyncio as redis

from config import Settings


@dataclass(slots=True)
class MemoryValue:
    value: str
    expires_at: float | None = None


class RedisService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client: redis.Redis | None = None
        self.memory_mode = settings.redis_url.startswith("memory://")
        self._memory: dict[str, MemoryValue] = {}

    async def connect(self) -> None:
        if self.memory_mode:
            return

        try:
            self.client = redis.from_url(self.settings.redis_url, decode_responses=True)
            await self.client.ping()
        except Exception:
            self.memory_mode = True
            self.client = None

    async def close(self) -> None:
        if self.client is not None:
            await self.client.close()

    async def _get(self, key: str) -> str | None:
        if self.memory_mode:
            value = self._memory.get(key)
            if value is None:
                return None
            if value.expires_at is not None and value.expires_at < time.time():
                self._memory.pop(key, None)
                return None
            return value.value
        if self.client is None:
            return None
        return await self.client.get(key)

    async def _set(self, key: str, value: str, ttl_seconds: int | None = None) -> None:
        if self.memory_mode:
            self._memory[key] = MemoryValue(
                value=value,
                expires_at=(time.time() + ttl_seconds) if ttl_seconds else None,
            )
            return
        if self.client is None:
            return
        await self.client.set(key, value, ex=ttl_seconds)

    async def _delete(self, key: str) -> None:
        if self.memory_mode:
            self._memory.pop(key, None)
            return
        if self.client is None:
            return
        await self.client.delete(key)

    async def store_session(self, user_id: str, jti: str, payload: dict[str, Any], ttl_seconds: int) -> None:
        key = f"session:{user_id}:{jti}"
        await self._set(key, json.dumps(payload), ttl_seconds=ttl_seconds)

    async def get_session(self, user_id: str, jti: str) -> dict[str, Any] | None:
        key = f"session:{user_id}:{jti}"
        raw = await self._get(key)
        return json.loads(raw) if raw else None

    async def delete_session(self, user_id: str, jti: str) -> None:
        key = f"session:{user_id}:{jti}"
        await self._delete(key)

    def build_query_cache_key(
        self,
        message: str,
        current_role: str | None,
        target_role: str | None,
    ) -> str:
        normalized = f"{message.lower().strip()}::{current_role or ''}::{target_role or ''}"
        return f"cache:query:{sha256(normalized.encode('utf-8')).hexdigest()}"

    async def get_cached_response(self, cache_key: str) -> dict[str, Any] | None:
        raw = await self._get(cache_key)
        return json.loads(raw) if raw else None

    async def set_cached_response(self, cache_key: str, payload: dict[str, Any], ttl_seconds: int = 21600) -> None:
        await self._set(cache_key, json.dumps(payload), ttl_seconds=ttl_seconds)

    async def check_rate_limit(self, identifier: str, *, limit: int, window_seconds: int) -> tuple[bool, int]:
        key = f"ratelimit:{identifier}"
        if self.memory_mode:
            current = await self._get(key)
            count = int(current or "0") + 1
            await self._set(key, str(count), ttl_seconds=window_seconds)
            return count <= limit, max(limit - count, 0)

        if self.client is None:
            return True, limit

        async with self.client.pipeline(transaction=True) as pipe:
            count, _ = await (
                pipe.incr(key)
                .expire(key, window_seconds, nx=True)
                .execute()
            )
        return int(count) <= limit, max(limit - int(count), 0)
