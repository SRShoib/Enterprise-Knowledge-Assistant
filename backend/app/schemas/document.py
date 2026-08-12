from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.document import DocumentKind, DocumentStatus


class DocumentUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    original_filename: str
    department: str
    document_kind: DocumentKind
    source_label: str | None = None
    allowed_roles: list[str]
    tags: list[str]
    chunk_count: int
    status: DocumentStatus
    last_ingested_at: datetime | None = None
    created_at: datetime


class DocumentListResponse(DocumentUploadResponse):
    summary: str | None = None


class DocumentAccessPayload(BaseModel):
    title: str = Field(..., min_length=3)
    department: str = Field(..., min_length=2)
    document_kind: DocumentKind = DocumentKind.OTHER
    source_label: str | None = None
    allowed_roles: list[str] = Field(..., min_length=1)
    tags: list[str] = Field(default_factory=list)
    summary: str | None = None
