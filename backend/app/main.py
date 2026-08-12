from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import admin, auth, chat, documents, evaluation, feedback
from app.core.config import configure_langsmith, get_settings
from app.db.base import Base
from app.db.session import engine
from app.models import AuditLog, ChatMessage, ChatSession, Document, Feedback, User


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_langsmith()
    Base.metadata.create_all(bind=engine)
    yield


settings = get_settings()
app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    # Pydantic v2 renders AnyHttpUrl with a trailing slash (e.g.
    # "http://localhost:3000/"), but browsers send the Origin without one.
    # Strip it so CORS origin matching succeeds.
    allow_origins=[str(settings.frontend_url).rstrip("/")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api/v1")
app.include_router(documents.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(feedback.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(evaluation.router, prefix="/api/v1")
