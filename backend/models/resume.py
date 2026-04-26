from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class ResumeMetadata(BaseModel):
    file_key: str
    file_name: str
    uploaded_at: datetime


class ResumeUploadResponse(BaseModel):
    file_key: str
    file_name: str
    extracted_text_preview: str


class DeleteResumeResponse(BaseModel):
    success: bool = True
