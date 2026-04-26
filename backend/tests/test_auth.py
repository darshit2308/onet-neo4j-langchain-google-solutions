from __future__ import annotations

import pytest

from .conftest import register_and_login


@pytest.mark.asyncio
async def test_register_and_login(client):
    access_token, user = await register_and_login(client)

    assert access_token
    assert user["email"] == "test@example.com"

    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "test@example.com", "password": "TestPassword!123"},
    )
    assert login_response.status_code == 200
    assert login_response.json()["user"]["name"] == "Test User"


@pytest.mark.asyncio
async def test_refresh_token(client):
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Refresh User",
            "email": "refresh@example.com",
            "password": "RefreshPassword!123"
        }
    )
    assert response.status_code == 200

    refresh_cookie = response.cookies.get("careerforge_refresh_token")
    refresh_response = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_cookie},
    )

    assert refresh_response.status_code == 200
    assert "access_token" in refresh_response.json()
