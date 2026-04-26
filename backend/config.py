import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import List


def _as_list(value: str | None, default: List[str] | None = None) -> List[str]:
    if value is None:
        return default or []
    return [item.strip() for item in value.split(",") if item.strip()]


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(slots=True)
class Settings:
    project_name: str
    api_prefix: str
    root_dir: Path
    mongodb_uri: str
    mongodb_db_name: str
    redis_url: str
    jwt_secret: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    refresh_token_expire_days: int
    google_client_id: str
    google_client_secret: str
    aws_access_key_id: str
    aws_secret_access_key: str
    aws_s3_bucket: str
    aws_region: str
    cors_origins: List[str]
    app_env: str
    debug: bool
    storage_endpoint_url: str | None
    resume_max_mb: int


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    backend_dir = Path(__file__).resolve().parent
    root_dir = backend_dir.parent

    return Settings(
        project_name=os.getenv("NEXT_PUBLIC_APP_NAME", "CareerForge AI"),
        api_prefix="/api/v1",
        root_dir=root_dir,
        mongodb_uri=os.getenv("MONGODB_URI", "mongomock://localhost"),
        mongodb_db_name=os.getenv("MONGODB_DB_NAME", "careerforge"),
        redis_url=os.getenv("REDIS_URL", "memory://localhost"),
        jwt_secret=os.getenv("JWT_SECRET", "change-me-in-production"),
        jwt_algorithm=os.getenv("JWT_ALGORITHM", "HS256"),
        access_token_expire_minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15")),
        refresh_token_expire_days=int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7")),
        google_client_id=os.getenv("GOOGLE_CLIENT_ID", ""),
        google_client_secret=os.getenv("GOOGLE_CLIENT_SECRET", ""),
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID", ""),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY", ""),
        aws_s3_bucket=os.getenv("AWS_S3_BUCKET", ""),
        aws_region=os.getenv("AWS_REGION", "us-east-1"),
        cors_origins=_as_list(os.getenv("CORS_ORIGINS"), ["http://localhost:3000"]),
        app_env=os.getenv("APP_ENV", "development"),
        debug=_as_bool(os.getenv("DEBUG"), default=True),
        storage_endpoint_url=os.getenv("AWS_ENDPOINT_URL"),
        resume_max_mb=int(os.getenv("RESUME_MAX_MB", "10")),
    )
