from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.feedback import Feedback
from app.models.user import User
from app.schemas.feedback import FeedbackCreate
from app.services.audit_service import audit_service


class FeedbackService:
    def create_feedback(self, db: Session, payload: FeedbackCreate, current_user: User) -> Feedback:
        message = db.query(ChatMessage).filter(ChatMessage.id == payload.message_id).first()
        if not message:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Chat message not found.",
            )

        feedback = Feedback(
            message_id=payload.message_id,
            user_id=current_user.id,
            rating=payload.rating,
            comment=payload.comment,
        )
        db.add(feedback)
        db.commit()
        db.refresh(feedback)

        audit_service.log_action(
            db=db,
            action="feedback_submitted",
            resource_type="chat_message",
            resource_id=str(payload.message_id),
            user_id=current_user.id,
            details=payload.rating,
        )
        return feedback


feedback_service = FeedbackService()

