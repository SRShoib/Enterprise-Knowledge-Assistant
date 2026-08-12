from sqlalchemy.orm import Session

from app.models.feedback import AuditLog


class AuditService:
    def log_action(
        self,
        db: Session,
        action: str,
        resource_type: str,
        resource_id: str,
        user_id: int | None = None,
        details: str | None = None,
    ) -> None:
        db.add(
            AuditLog(
                user_id=user_id,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                details=details,
            )
        )
        db.commit()


audit_service = AuditService()

