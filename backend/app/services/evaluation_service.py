import os

from app.core.config import get_settings
from app.schemas.evaluation import EvaluationRequest, EvaluationResponse


class EvaluationService:
    def configure_tracing(self) -> None:
        settings = get_settings()
        if settings.langsmith_api_key:
            os.environ["LANGCHAIN_TRACING_V2"] = str(settings.langchain_tracing_v2).lower()
            os.environ["LANGSMITH_API_KEY"] = settings.langsmith_api_key
            os.environ["LANGSMITH_PROJECT"] = settings.langsmith_project

    def evaluate(self, payload: EvaluationRequest) -> EvaluationResponse:
        self.configure_tracing()

        # This lightweight implementation keeps the endpoint usable even when
        # external evaluator dependencies are not fully configured.
        overlap_tokens = set(payload.answer.lower().split()) & set(payload.ground_truth.lower().split())
        answer_score = min(len(overlap_tokens) / max(len(payload.ground_truth.split()), 1), 1.0)
        context_score = min(
            sum(1 for context in payload.contexts if any(token in context.lower() for token in overlap_tokens))
            / max(len(payload.contexts), 1),
            1.0,
        )
        faithfulness_score = min((answer_score + context_score) / 2, 1.0)

        return EvaluationResponse(
            answer_relevancy=answer_score,
            faithfulness=faithfulness_score,
            context_precision=context_score,
            trace_enabled=bool(get_settings().langsmith_api_key),
        )


evaluation_service = EvaluationService()
