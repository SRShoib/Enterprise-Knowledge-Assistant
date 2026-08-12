import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.document import DocumentListResponse, DocumentUploadResponse
from app.services.document_service import document_service
from app.services.ingestion_service import ingestion_service


router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentUploadResponse)
def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    department: str = Form(...),
    document_kind: str = Form("other"),
    source_label: str | None = Form(None),
    allowed_roles: str = Form(...),
    tags: str = Form("[]"),
    summary: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentUploadResponse:
    try:
        parsed_roles = json.loads(allowed_roles)
        parsed_tags = json.loads(tags)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`allowed_roles` and `tags` must be valid JSON arrays.",
        ) from exc

    if not isinstance(parsed_roles, list) or not all(isinstance(item, str) for item in parsed_roles):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`allowed_roles` must be a JSON array of strings.",
        )
    if not isinstance(parsed_tags, list) or not all(isinstance(item, str) for item in parsed_tags):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`tags` must be a JSON array of strings.",
        )

    document = document_service.save_upload(
        db=db,
        file=file,
        title=title,
        department=department,
        document_kind=document_kind,
        source_label=source_label,
        allowed_roles=parsed_roles,
        tags=parsed_tags,
        summary=summary,
        current_user=current_user,
    )
    # ingestion_service.ingest_document marks the document FAILED on error and
    # re-raises, so we just surface the error here.
    document = ingestion_service.ingest_document(db, document, current_user.id)
    return document


@router.get("", response_model=list[DocumentListResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DocumentListResponse]:
    return document_service.list_documents_for_user(db, current_user)
