from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import auth, chat, history, resume, user
from config import get_settings
from services.auth_service import AuthService
from services.chat_service import ChatService
from services.mongo_service import MongoService
from services.redis_service import RedisService
from services.storage_service import StorageService


def create_app() -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        mongo_service = MongoService(settings)
        redis_service = RedisService(settings)
        storage_service = StorageService(settings)
        await mongo_service.connect()
        await redis_service.connect()

        app.state.settings = settings
        app.state.mongo_service = mongo_service
        app.state.redis_service = redis_service
        app.state.storage_service = storage_service
        app.state.auth_service = AuthService(settings, mongo_service, redis_service)
        app.state.chat_service = ChatService(settings, mongo_service, redis_service, storage_service)
        yield
        await redis_service.close()
        await mongo_service.close()

    app = FastAPI(
        title=settings.project_name,
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Type", "Last-Event-ID"],
    )

    app.include_router(auth.router, prefix=f"{settings.api_prefix}/auth", tags=["auth"])
    app.include_router(chat.router, prefix=f"{settings.api_prefix}/chat", tags=["chat"])
    app.include_router(history.router, prefix=f"{settings.api_prefix}/history", tags=["history"])
    app.include_router(resume.router, prefix=f"{settings.api_prefix}/resume", tags=["resume"])
    app.include_router(user.router, prefix=f"{settings.api_prefix}/user", tags=["user"])

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    return app


app = create_app()
