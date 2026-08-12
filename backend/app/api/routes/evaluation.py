from fastapi import APIRouter, Depends

from app.api.deps import require_roles
from app.models.user import UserRole
from app.schemas.evaluation import EvaluationRequest, EvaluationResponse
from app.services.evaluation_service import evaluation_service


router = APIRouter(prefix="/evaluation", tags=["Evaluation"])


@router.post("/ragas", response_model=EvaluationResponse)
def run_ragas_evaluation(
    payload: EvaluationRequest,
    _=Depends(require_roles(UserRole.ADMIN)),
) -> EvaluationResponse:
    return evaluation_service.evaluate(payload)

