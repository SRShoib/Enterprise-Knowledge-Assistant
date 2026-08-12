from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.document import Document
from app.models.user import User
from app.schemas.admin import DashboardStats, LowConfidenceQuery, QuestionStat


class AdminService:
    def get_dashboard_stats(self, db: Session) -> DashboardStats:
        total_documents = db.query(Document).count()
        total_users = db.query(User).count()

        question_rows = (
            db.query(ChatMessage.question, func.count(ChatMessage.id).label("count"))
            .group_by(ChatMessage.question)
            .order_by(func.count(ChatMessage.id).desc())
            .limit(5)
            .all()
        )
        low_confidence_rows = (
            db.query(ChatMessage)
            .order_by(ChatMessage.confidence_score.asc())
            .limit(5)
            .all()
        )

        return DashboardStats(
            total_documents=total_documents,
            total_users=total_users,
            most_asked_questions=[
                QuestionStat(question=row.question, count=row.count) for row in question_rows
            ],
            low_confidence_queries=[
                LowConfidenceQuery(
                    id=row.id,
                    question=row.question,
                    confidence_score=row.confidence_score,
                )
                for row in low_confidence_rows
            ],
        )


admin_service = AdminService()

