from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FeedbackCreate(BaseModel):
    message_id: int
    rating: str = Field(..., pattern="^(positive|negative)$")
    comment: str | None = None


class FeedbackResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    message_id: int
    rating: str
    comment: str | None
    created_at: datetime

