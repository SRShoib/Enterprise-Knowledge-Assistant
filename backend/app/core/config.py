import os
from functools import lru_cache
from pathlib import Path

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "Enterprise Knowledge Assistant API"
    app_env: str = "development"
    secret_key: str = Field(..., min_length=16)
    access_token_expire_minutes: int = 120
    database_url: str
    openai_api_key: str = ""
    openai_chat_model: str = "gpt-4.1-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    pinecone_api_key: str = ""
    pinecone_index_name: str = "enterprise-knowledge-assistant"
    pinecone_cloud: str = "aws"
    pinecone_region: str = "us-east-1"
    langsmith_api_key: str = ""
    langsmith_project: str = "enterprise-knowledge-assistant"
    langchain_tracing_v2: bool = False
    frontend_url: AnyHttpUrl = "http://localhost:3000"
    upload_dir: str = "uploads"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def upload_path(self) -> Path:
        return BASE_DIR / self.upload_dir


@lru_cache
def get_settings() -> Settings:
    return Settings()


def configure_langsmith() -> None:
    """Bridge LangSmith settings into os.environ so LangChain can trace.

    LangChain decides whether to send traces by reading these OS environment
    variables at call time. pydantic-settings only loads the .env values into the
    Settings object, so without this bridge LangChain never sees them and nothing
    reaches LangSmith. Call this once at application startup.
    """
    settings = get_settings()
    if not settings.langsmith_api_key:
        return

    os.environ["LANGCHAIN_TRACING_V2"] = "true" if settings.langchain_tracing_v2 else "false"
    # Set both the LANGCHAIN_* and LANGSMITH_* names for cross-version compatibility.
    os.environ["LANGCHAIN_API_KEY"] = settings.langsmith_api_key
    os.environ["LANGSMITH_API_KEY"] = settings.langsmith_api_key
    os.environ["LANGCHAIN_PROJECT"] = settings.langsmith_project
    os.environ["LANGSMITH_PROJECT"] = settings.langsmith_project
