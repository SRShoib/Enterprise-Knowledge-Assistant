from datetime import datetime

from sqlalchemy.orm import Session

from app.chains.chat_chain import generate_answer
from app.chains.citation_builder import build_citations
from app.models.chat import ChatMessage, ChatSession
from app.models.user import User
from app.retrieval.hybrid_retriever import retrieve_context
from app.schemas.chat import ChatResponse
from app.services.audit_service import audit_service


class RagService:
    def _ensure_session(self, db: Session, current_user: User, session_id: int | None) -> ChatSession:
        if session_id:
            session = (
                db.query(ChatSession)
                .filter(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
                .first()
            )
            if session:
                return session

        session = ChatSession(user_id=current_user.id)
        db.add(session)
        db.commit()
        db.refresh(session)
        return session

    def _build_session_name(self, question: str) -> str:
        normalized = " ".join(question.split())
        return normalized[:60] if normalized else "New Chat"

    def ask(
        self,
        db: Session,
        question: str,
        top_k: int,
        current_user: User,
        session_id: int | None,
    ) -> ChatResponse:
        session = self._ensure_session(db, current_user, session_id)
        matches = retrieve_context(question, current_user.role.value, top_k)
        answer, confidence = generate_answer(question, matches)
        if not session.last_question:
            session.session_name = self._build_session_name(question)
        session.last_question = question

        citations = build_citations(matches)

        chat_message = ChatMessage(
            session_id=session.id,
            user_id=current_user.id,
            question=question,
            answer=answer,
            citations=[item.model_dump() for item in citations],
            confidence_score=confidence,
        )
        db.add(chat_message)
        db.commit()
        db.refresh(session)

        audit_service.log_action(
            db=db,
            action="question_answered",
            resource_type="chat_session",
            resource_id=str(session.id),
            user_id=current_user.id,
            details=question,
        )

        return ChatResponse(
            session_id=session.id,
            session_name=session.session_name,
            answer=answer,
            citations=citations,
            confidence_score=confidence,
            created_at=datetime.utcnow(),
        )


rag_service = RagService()
