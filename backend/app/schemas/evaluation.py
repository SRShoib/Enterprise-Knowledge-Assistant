from pydantic import BaseModel


class EvaluationRequest(BaseModel):
    question: str
    answer: str
    contexts: list[str]
    ground_truth: str


class EvaluationResponse(BaseModel):
    answer_relevancy: float
    faithfulness: float
    context_precision: float
    trace_enabled: bool
