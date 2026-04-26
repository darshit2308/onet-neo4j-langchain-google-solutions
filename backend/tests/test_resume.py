from __future__ import annotations

import pytest

from .conftest import register_and_login


MINIMAL_PDF = (
    b"%PDF-1.4\n"
    b"1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
    b"2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n"
    b"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R>>endobj\n"
    b"4 0 obj<</Length 44>>stream\nBT /F1 12 Tf 50 90 Td (CareerForge Resume) Tj ET\nendstream endobj\n"
    b"xref\n0 5\n0000000000 65535 f \n0000000010 00000 n \n0000000062 00000 n \n0000000117 00000 n \n0000000205 00000 n \n"
    b"trailer<</Root 1 0 R/Size 5>>\nstartxref\n312\n%%EOF"
)


@pytest.mark.asyncio
async def test_upload_and_delete_resume(client):
    access_token, _ = await register_and_login(client)

    upload_response = await client.post(
        "/api/v1/resume/upload",
        files={"file": ("resume.pdf", MINIMAL_PDF, "application/pdf")},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert upload_response.status_code == 200
    assert upload_response.json()["file_name"] == "resume.pdf"

    delete_response = await client.delete(
        "/api/v1/resume",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert delete_response.status_code == 200
    assert delete_response.json()["success"] is True
