from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest_asyncio
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient


ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("MONGODB_URI", "mongomock://localhost")
os.environ.setdefault("MONGODB_DB_NAME", "careerforge_test")
os.environ.setdefault("REDIS_URL", "memory://localhost")
os.environ.setdefault("JWT_SECRET", "test-secret-key-at-least-32-chars")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("NEXT_PUBLIC_APP_NAME", "CareerForge AI")

from main import create_app


@pytest_asyncio.fixture
async def app():
    application = create_app()
    async with LifespanManager(application):
        yield application


@pytest_asyncio.fixture
async def client(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as async_client:
        yield async_client


async def register_and_login(client: AsyncClient):
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "TestPassword!123"
        }
    )
    response.raise_for_status()
    data = response.json()
    return data["access_token"], data["user"]
