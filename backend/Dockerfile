# syntax=docker/dockerfile:1

# ── Production image for the FastAPI backend ─────────────────────────
FROM python:3.12-slim

# Keep Python lean and predictable inside containers
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Install dependencies first so this layer is cached unless requirements change
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the application code
COPY . .

# Run as a non-root user; make sure the uploads dir exists and is writable
RUN useradd --create-home --uid 1001 appuser \
    && mkdir -p /app/uploads \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# Production server (no --reload). Listens on $PORT when the host provides one
# (e.g. Render), else 8000 for local docker compose. Workers via WEB_CONCURRENCY.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers ${WEB_CONCURRENCY:-2}"]
