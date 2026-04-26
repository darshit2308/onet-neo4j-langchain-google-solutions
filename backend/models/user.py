from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


ThemePreference = Literal["dark", "light", "system"]
AuthProvider = Literal["email", "google"]


class UserPreferences(BaseModel):
    theme: ThemePreference = "dark"
    default_current_role: str | None = None
    default_target_role: str | None = None


class UserResumeRef(BaseModel):
    file_key: str | None = None
    file_name: str | None = None
    uploaded_at: datetime | None = None


class UserDocument(BaseModel):
    id: str
    email: EmailStr
    name: str
    avatar_url: str | None = None
    hashed_password: str | None = None
    auth_provider: AuthProvider = "email"
    google_id: str | None = None
    created_at: datetime
    updated_at: datetime
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    resume: UserResumeRef = Field(default_factory=UserResumeRef)


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    name: str
    avatar_url: str | None = None
    auth_provider: AuthProvider = "email"
    google_id: str | None = None
    created_at: datetime
    updated_at: datetime
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    resume: UserResumeRef = Field(default_factory=UserResumeRef)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class GoogleAuthRequest(BaseModel):
    id_token: str = Field(min_length=32)


class RefreshTokenRequest(BaseModel):
    refresh_token: str | None = None


class UserProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    preferences: UserPreferences | None = None


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    user: UserResponse


class AccessTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
