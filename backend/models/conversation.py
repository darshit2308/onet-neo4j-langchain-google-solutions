from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


MessageRole = Literal["user", "assistant"]
MessageContentType = Literal["text", "roadmap"]
AgentNodeStatusType = Literal["pending", "running", "done", "skipped"]


class AgentTraceEntry(BaseModel):
    node_name: str
    status: Literal["running", "done", "skipped"]
    duration_ms: int = 0


class ConversationMetadata(BaseModel):
    current_role: str | None = None
    target_role: str | None = None
    resume_used: bool = False


class ConversationSummary(BaseModel):
    id: str
    user_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    last_message_preview: str = ""
    metadata: ConversationMetadata = Field(default_factory=ConversationMetadata)


class MessageDocument(BaseModel):
    id: str
    conversation_id: str
    user_id: str
    role: MessageRole
    content: str
    content_type: MessageContentType = "text"
    agent_trace: list[AgentTraceEntry] = Field(default_factory=list)
    created_at: datetime
    tokens_used: int | None = None


class StartChatRequest(BaseModel):
    conversation_id: str | None = None
    message: str = Field(min_length=1, max_length=12000)
    current_role: str | None = Field(default=None, max_length=160)
    target_role: str | None = Field(default=None, max_length=160)
    resume_key: str | None = None


class StartChatResponse(BaseModel):
    conversation_id: str
    message_id: str


class HistoryResponse(BaseModel):
    conversations: list[ConversationSummary]
    total: int
    page: int


class ConversationDetailResponse(BaseModel):
    conversation: ConversationSummary
    messages: list[MessageDocument]


class RenameConversationRequest(BaseModel):
    title: str = Field(min_length=2, max_length=120)


class UpdateRoadmapProgressRequest(BaseModel):
    action_plan: dict[str, Any]


class MessageStatusResponse(BaseModel):
    message_id: str
    status: Literal["pending", "streaming", "complete", "error"]
    message: MessageDocument | None = None
    error: str | None = None
