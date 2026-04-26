from __future__ import annotations

import io
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

import boto3
import pdfplumber

from config import Settings


class StorageService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.local_dir = settings.root_dir / "backend" / ".storage"
        self.local_dir.mkdir(parents=True, exist_ok=True)
        self.use_s3 = bool(
            settings.aws_access_key_id
            and settings.aws_secret_access_key
            and settings.aws_s3_bucket
        )
        self.client = None
        if self.use_s3:
            self.client = boto3.client(
                "s3",
                region_name=settings.aws_region,
                aws_access_key_id=settings.aws_access_key_id,
                aws_secret_access_key=settings.aws_secret_access_key,
                endpoint_url=settings.storage_endpoint_url,
            )

    def build_file_key(self, user_id: str, file_name: str) -> str:
        safe_name = file_name.replace("/", "-").replace("\\", "-")
        return f"resumes/{user_id}/{uuid4().hex}-{safe_name}"

    async def upload_resume(self, user_id: str, file_name: str, file_bytes: bytes) -> tuple[str, datetime]:
        file_key = self.build_file_key(user_id, file_name)
        uploaded_at = datetime.now(timezone.utc)

        if self.client is not None:
            self.client.put_object(
                Bucket=self.settings.aws_s3_bucket,
                Key=file_key,
                Body=file_bytes,
                ContentType="application/pdf",
            )
            return file_key, uploaded_at

        file_path = self.local_dir / file_key
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_bytes(file_bytes)
        return file_key, uploaded_at

    async def download_file_bytes(self, file_key: str) -> bytes | None:
        if self.client is not None:
            try:
                response = self.client.get_object(
                    Bucket=self.settings.aws_s3_bucket,
                    Key=file_key,
                )
                return response["Body"].read()
            except Exception:
                return None

        file_path = self.local_dir / file_key
        if not file_path.exists():
            return None
        return file_path.read_bytes()

    async def delete_file(self, file_key: str) -> None:
        if self.client is not None:
            try:
                self.client.delete_object(Bucket=self.settings.aws_s3_bucket, Key=file_key)
            except Exception:
                return
            return

        file_path = self.local_dir / file_key
        if file_path.exists():
            file_path.unlink()

    def extract_pdf_preview(self, file_bytes: bytes, *, max_chars: int = 400) -> str:
        buffer = io.BytesIO(file_bytes)
        extracted: list[str] = []

        with pdfplumber.open(buffer) as pdf:
            for page in pdf.pages[:3]:
                extracted.append(page.extract_text() or "")

        preview = "\n".join(extracted).strip()
        return preview[:max_chars]
