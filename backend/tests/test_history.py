from __future__ import annotations

import pytest

from .conftest import register_and_login


@pytest.mark.asyncio
async def test_history_crud(client, app):
    access_token, user = await register_and_login(client)
    mongo = app.state.mongo_service

    conversation = await mongo.create_conversation(
        {
            "user_id": user["id"],
            "title": "Teacher to Data Science",
            "metadata": {"current_role": "teacher", "target_role": "data scientist", "resume_used": False}
        }
    )
    await mongo.create_message(
        {
            "conversation_id": conversation["id"],
            "user_id": user["id"],
            "role": "user",
            "content": "How do I transition?",
            "content_type": "text"
        }
    )

    list_response = await client.get(
        "/api/v1/history",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert list_response.status_code == 200
    assert list_response.json()["conversations"][0]["title"] == "Teacher to Data Science"

    rename_response = await client.patch(
        f"/api/v1/history/{conversation['id']}/title",
        json={"title": "Teacher to ML Transition"},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert rename_response.status_code == 200
    assert rename_response.json()["conversation"]["title"] == "Teacher to ML Transition"

    delete_response = await client.delete(
        f"/api/v1/history/{conversation['id']}",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert delete_response.status_code == 200
    assert delete_response.json()["success"] is True
