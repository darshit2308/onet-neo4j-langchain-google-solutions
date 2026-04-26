from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status

from middleware.auth_middleware import get_current_user
from middleware.rate_limiter import rate_limit
from models.resume import DeleteResumeResponse, ResumeUploadResponse


router = APIRouter()


@router.post("/upload", response_model=ResumeUploadResponse, dependencies=[Depends(rate_limit(20, 60))])
async def upload_resume(
    request: Request,
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    settings = request.app.state.settings
    storage_service = request.app.state.storage_service
    mongo_service = request.app.state.mongo_service

    if file.content_type != "application/pdf" and not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only PDF files are supported.")

    file_bytes = await file.read()
    max_bytes = settings.resume_max_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Resume must be smaller than {settings.resume_max_mb}MB.",
        )

    file_key, uploaded_at = await storage_service.upload_resume(user["id"], file.filename, file_bytes)
    preview = storage_service.extract_pdf_preview(file_bytes)
    await mongo_service.update_user(
        user["id"],
        {
            "resume": {
                "file_key": file_key,
                "file_name": file.filename,
                "uploaded_at": uploaded_at,
            }
        },
    )
    return ResumeUploadResponse(
        file_key=file_key,
        file_name=file.filename,
        extracted_text_preview=preview,
    )


@router.delete("", response_model=DeleteResumeResponse, dependencies=[Depends(rate_limit(20, 60))])
async def delete_resume(request: Request, user=Depends(get_current_user)):
    storage_service = request.app.state.storage_service
    mongo_service = request.app.state.mongo_service
    resume = (user.get("resume") or {})
    file_key = resume.get("file_key")
    if file_key:
        await storage_service.delete_file(file_key)
    await mongo_service.update_user(
        user["id"],
        {
            "resume": {
                "file_key": None,
                "file_name": None,
                "uploaded_at": None,
            }
        },
    )
    return DeleteResumeResponse(success=True)
