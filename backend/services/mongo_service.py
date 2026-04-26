from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import mongomock
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING

from config import Settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class MongoService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client: AsyncIOMotorClient | mongomock.MongoClient | None = None
        self.db: AsyncIOMotorDatabase | mongomock.database.Database | None = None
        self.is_mock = settings.mongodb_uri.startswith("mongomock://")

    async def connect(self) -> None:
        if self.client is not None:
            return

        if self.is_mock:
            self.client = mongomock.MongoClient()
            self.db = self.client[self.settings.mongodb_db_name]
        else:
            self.client = AsyncIOMotorClient(self.settings.mongodb_uri)
            self.db = self.client[self.settings.mongodb_db_name]

        await self.ensure_indexes()

    async def close(self) -> None:
        if self.client is None:
            return
        self.client.close()
        self.client = None
        self.db = None

    async def ensure_indexes(self) -> None:
        users = self.users
        conversations = self.conversations
        messages = self.messages

        if self.is_mock:
            users.create_index([("email", ASCENDING)], unique=True)
            users.create_index([("google_id", ASCENDING)], sparse=True)
            conversations.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
            messages.create_index([("conversation_id", ASCENDING), ("created_at", ASCENDING)])
            messages.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
            return

        await users.create_index([("email", ASCENDING)], unique=True)
        await users.create_index([("google_id", ASCENDING)], sparse=True)
        await conversations.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
        await messages.create_index([("conversation_id", ASCENDING), ("created_at", ASCENDING)])
        await messages.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])

    @property
    def users(self):
        assert self.db is not None
        return self.db["users"]

    @property
    def conversations(self):
        assert self.db is not None
        return self.db["conversations"]

    @property
    def messages(self):
        assert self.db is not None
        return self.db["messages"]

    def object_id(self, value: str | ObjectId) -> ObjectId:
        if isinstance(value, ObjectId):
            return value
        return ObjectId(value)

    def normalize_document(self, document: Any) -> Any:
        if isinstance(document, ObjectId):
            return str(document)
        if isinstance(document, list):
            return [self.normalize_document(item) for item in document]
        if isinstance(document, dict):
            normalized = {}
            for key, value in document.items():
                mapped_key = "id" if key == "_id" else key
                normalized[mapped_key] = self.normalize_document(value)
            return normalized
        return document

    async def insert_one(self, collection, document: dict[str, Any]) -> str:
        if self.is_mock:
            result = collection.insert_one(document)
        else:
            result = await collection.insert_one(document)
        return str(result.inserted_id)

    async def find_one(self, collection, query: dict[str, Any]) -> dict[str, Any] | None:
        document = collection.find_one(query) if self.is_mock else await collection.find_one(query)
        return self.normalize_document(document) if document else None

    async def update_one(self, collection, query: dict[str, Any], update: dict[str, Any]) -> int:
        if self.is_mock:
            result = collection.update_one(query, update)
        else:
            result = await collection.update_one(query, update)
        return int(result.modified_count)

    async def delete_one(self, collection, query: dict[str, Any]) -> int:
        if self.is_mock:
            result = collection.delete_one(query)
        else:
            result = await collection.delete_one(query)
        return int(result.deleted_count)

    async def count_documents(self, collection, query: dict[str, Any]) -> int:
        if self.is_mock:
            return int(collection.count_documents(query))
        return int(await collection.count_documents(query))

    async def list_documents(
        self,
        collection,
        query: dict[str, Any],
        *,
        sort: list[tuple[str, int]],
        skip: int = 0,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        if self.is_mock:
            cursor = collection.find(query).sort(sort).skip(skip).limit(limit)
            return [self.normalize_document(document) for document in cursor]

        cursor = collection.find(query).sort(sort).skip(skip).limit(limit)
        documents = await cursor.to_list(length=limit)
        return [self.normalize_document(document) for document in documents]

    async def create_user(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = utcnow()
        document = {
            "_id": ObjectId(),
            "email": payload["email"].lower().strip(),
            "name": payload["name"].strip(),
            "avatar_url": payload.get("avatar_url"),
            "hashed_password": payload.get("hashed_password"),
            "auth_provider": payload.get("auth_provider", "email"),
            "google_id": payload.get("google_id"),
            "created_at": now,
            "updated_at": now,
            "preferences": payload.get(
                "preferences",
                {
                    "theme": "dark",
                    "default_current_role": None,
                    "default_target_role": None,
                },
            ),
            "resume": payload.get(
                "resume",
                {"file_key": None, "file_name": None, "uploaded_at": None},
            ),
        }
        await self.insert_one(self.users, document)
        return self.normalize_document(document)

    async def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        return await self.find_one(self.users, {"email": email.lower().strip()})

    async def get_user_by_google_id(self, google_id: str) -> dict[str, Any] | None:
        return await self.find_one(self.users, {"google_id": google_id})

    async def get_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        return await self.find_one(self.users, {"_id": self.object_id(user_id)})

    async def update_user(self, user_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        updates["updated_at"] = utcnow()
        await self.update_one(self.users, {"_id": self.object_id(user_id)}, {"$set": updates})
        return await self.get_user_by_id(user_id)

    async def create_conversation(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = utcnow()
        document = {
            "_id": ObjectId(),
            "user_id": self.object_id(payload["user_id"]),
            "title": payload["title"],
            "created_at": now,
            "updated_at": now,
            "message_count": payload.get("message_count", 0),
            "last_message_preview": payload.get("last_message_preview", ""),
            "metadata": payload.get(
                "metadata",
                {
                    "current_role": None,
                    "target_role": None,
                    "resume_used": False,
                },
            ),
        }
        await self.insert_one(self.conversations, document)
        return self.normalize_document(document)

    async def get_conversation(self, user_id: str, conversation_id: str) -> dict[str, Any] | None:
        return await self.find_one(
            self.conversations,
            {"_id": self.object_id(conversation_id), "user_id": self.object_id(user_id)},
        )

    async def list_conversations(
        self,
        user_id: str,
        *,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], int]:
        skip = max(page - 1, 0) * limit
        query = {"user_id": self.object_id(user_id)}
        conversations = await self.list_documents(
            self.conversations,
            query,
            sort=[("updated_at", DESCENDING)],
            skip=skip,
            limit=limit,
        )
        total = await self.count_documents(self.conversations, query)
        return conversations, total

    async def update_conversation(
        self,
        user_id: str,
        conversation_id: str,
        updates: dict[str, Any],
    ) -> dict[str, Any] | None:
        updates["updated_at"] = utcnow()
        await self.update_one(
            self.conversations,
            {"_id": self.object_id(conversation_id), "user_id": self.object_id(user_id)},
            {"$set": updates},
        )
        return await self.get_conversation(user_id, conversation_id)

    async def delete_conversation(self, user_id: str, conversation_id: str) -> bool:
        conversation_oid = self.object_id(conversation_id)
        await self.delete_one(
            self.conversations,
            {"_id": conversation_oid, "user_id": self.object_id(user_id)},
        )
        if self.is_mock:
            self.messages.delete_many({"conversation_id": conversation_oid, "user_id": self.object_id(user_id)})
        else:
            await self.messages.delete_many({"conversation_id": conversation_oid, "user_id": self.object_id(user_id)})
        return True

    async def create_message(self, payload: dict[str, Any]) -> dict[str, Any]:
        message_id = self.object_id(payload.get("id", ObjectId()))
        document = {
            "_id": message_id,
            "conversation_id": self.object_id(payload["conversation_id"]),
            "user_id": self.object_id(payload["user_id"]),
            "role": payload["role"],
            "content": payload["content"],
            "content_type": payload.get("content_type", "text"),
            "agent_trace": payload.get("agent_trace", []),
            "created_at": payload.get("created_at", utcnow()),
            "tokens_used": payload.get("tokens_used"),
        }
        await self.insert_one(self.messages, document)
        return self.normalize_document(document)

    async def get_message(self, user_id: str, message_id: str) -> dict[str, Any] | None:
        return await self.find_one(
            self.messages,
            {"_id": self.object_id(message_id), "user_id": self.object_id(user_id)},
        )

    async def list_messages(self, user_id: str, conversation_id: str) -> list[dict[str, Any]]:
        return await self.list_documents(
            self.messages,
            {"conversation_id": self.object_id(conversation_id), "user_id": self.object_id(user_id)},
            sort=[("created_at", ASCENDING)],
            limit=500,
        )

    async def update_message(self, user_id: str, message_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        await self.update_one(
            self.messages,
            {"_id": self.object_id(message_id), "user_id": self.object_id(user_id)},
            {"$set": updates},
        )
        return await self.get_message(user_id, message_id)

    async def delete_all_conversations_for_user(self, user_id: str) -> bool:
        user_oid = self.object_id(user_id)
        if self.is_mock:
            self.conversations.delete_many({"user_id": user_oid})
            self.messages.delete_many({"user_id": user_oid})
        else:
            await self.conversations.delete_many({"user_id": user_oid})
            await self.messages.delete_many({"user_id": user_oid})
        return True
