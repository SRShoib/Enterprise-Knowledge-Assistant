import json
import shutil
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.document import Document, DocumentKind, DocumentStatus
from app.models.user import User, UserRole
from app.services.audit_service import audit_service


class DocumentService:
    allowed_extensions = {".pdf", ".txt", ".docx"}
    allowed_role_values = {role.value for role in UserRole}

    def save_upload(
        self,
        db: Session,
        file: UploadFile,
        title: str,
        department: str,
        document_kind: str,
        source_label: str | None,
        allowed_roles: list[str],
        tags: list[str],
        summary: str | None,
        current_user: User,
    ) -> Document:
        extension = Path(file.filename or "").suffix.lower()
        if extension not in self.allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF, TXT, and DOCX files are supported.",
            )
        if not allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one allowed role is required.",
            )
        invalid_roles = [role for role in allowed_roles if role not in self.allowed_role_values]
        if invalid_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported roles provided: {', '.join(invalid_roles)}.",
            )
        try:
            parsed_kind = DocumentKind(document_kind)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported document kind: {document_kind}.",
            ) from exc
        if current_user.role != UserRole.ADMIN and allowed_roles != [current_user.role.value]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Non-admin users can only upload documents for their own role.",
            )

        settings = get_settings()
        settings.upload_path.mkdir(parents=True, exist_ok=True)

        stored_filename = f"{uuid4()}{extension}"
        file_path = settings.upload_path / stored_filename

        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        try:
            document = Document(
                title=title.strip(),
                original_filename=file.filename or stored_filename,
                stored_filename=stored_filename,
                mime_type=file.content_type or "application/octet-stream",
                file_path=str(file_path),
                department=department.strip(),
                document_kind=parsed_kind,
                source_label=source_label.strip() if source_label else None,
                allowed_roles=allowed_roles,
                tags=[tag.strip() for tag in tags if tag.strip()],
                summary=summary.strip() if summary else None,
                uploaded_by=current_user.id,
                status=DocumentStatus.UPLOADED,
            )
            db.add(document)
            db.commit()
            db.refresh(document)
        except Exception:
            db.rollback()
            if file_path.exists():
                file_path.unlink()
            raise

        audit_service.log_action(
            db=db,
            action="document_uploaded",
            resource_type="document",
            resource_id=str(document.id),
            user_id=current_user.id,
            details=json.dumps({"title": title, "department": department}),
        )
        return document

    def list_documents_for_user(self, db: Session, current_user: User) -> list[Document]:
        if current_user.role == UserRole.ADMIN:
            return db.query(Document).order_by(Document.created_at.desc()).all()

        return (
            db.query(Document)
            .filter(Document.allowed_roles.contains([current_user.role.value]))
            .order_by(Document.created_at.desc())
            .all()
        )


document_service = DocumentService()
