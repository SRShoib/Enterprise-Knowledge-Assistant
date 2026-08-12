from pydantic import BaseModel


class QuestionStat(BaseModel):
    question: str
    count: int


class LowConfidenceQuery(BaseModel):
    id: int
    question: str
    confidence_score: float


class DashboardStats(BaseModel):
    total_documents: int
    total_users: int
    most_asked_questions: list[QuestionStat]
    low_confidence_queries: list[LowConfidenceQuery]

