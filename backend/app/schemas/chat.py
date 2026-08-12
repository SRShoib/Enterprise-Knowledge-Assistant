from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=3)
    session_id: int | None = None
    top_k: int = Field(default=4, ge=1, le=10)


class CitationItem(BaseModel):
    document_id: str
    title: str
    chunk_id: str
    content_preview: str
    score: float


class ChatResponse(BaseModel):
    session_id: int
    session_name: str
    answer: str
    citations: list[CitationItem]
    confidence_score: float
    created_at: datetime


class ChatHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question: str
    answer: str
    confidence_score: float
    citations: list[dict]
    created_at: datetime
