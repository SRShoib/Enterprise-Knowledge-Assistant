# Enterprise Knowledge Assistant

Production-style starter for an enterprise RAG assistant built with Next.js, FastAPI, LangChain, OpenAI, Pinecone, PostgreSQL, JWT authentication, LangSmith tracing, and a lightweight RAGAS evaluation module.

The current product framing is an internal knowledge operations workspace: teams upload governed policies, procedures, handbooks, references, and playbooks, then search them through a citation-aware assistant.

## What is included
- Next.js frontend with login, signup, chat workspace, upload page, admin dashboard, and citations panel
- FastAPI backend with modular routes, services, SQLAlchemy models, Pydantic schemas, JWT auth, and RBAC
- Pinecone-based vector indexing and PostgreSQL metadata storage
- Permission-aware retrieval so users only see chunks allowed for their role
- Chat history, feedback, audit logging, admin insights, and evaluation endpoint
- `.env.example` files, Docker Compose, sample metadata, seed users, and route summary

## Roles
- `Admin`
- `HR`
- `Engineer`
- `Sales`

## Project structure
```text
.
├── backend
│   ├── app
│   │   ├── api
│   │   ├── core
│   │   ├── data
│   │   ├── db
│   │   ├── integrations
│   │   ├── models
│   │   ├── schemas
│   │   └── services
│   ├── requirements.txt
│   └── uploads
├── frontend
│   ├── app
│   ├── components
│   └── lib
├── API_ROUTES.md
└── docker-compose.yml
```

## Backend overview
- `app/main.py` boots FastAPI, creates tables, enables CORS, and mounts all routers.
- `app/models` stores SQLAlchemy models for users, documents, chat, feedback, and audit logs.
- `app/services/document_service.py` saves uploads and metadata such as document kind, source label, and role visibility.
- `app/services/ingestion_service.py` parses PDF/TXT/DOCX files, chunks text, generates embeddings, and upserts vectors to Pinecone.
- `app/services/rag_service.py` performs role-filtered retrieval, names sessions from the first question, calls OpenAI through LangChain, and saves grounded chat responses with citations.
- `app/services/admin_service.py` powers the dashboard metrics.
- `app/services/evaluation_service.py` enables LangSmith tracing env vars and exposes a lightweight evaluation response shape aligned to RAGAS metrics.

## Frontend overview
- `frontend/app/page.tsx` provides the main chat UI.
- `frontend/app/(auth)` contains login and signup screens.
- `frontend/app/upload/page.tsx` handles document upload and ingestion.
- `frontend/app/dashboard/page.tsx` renders admin-only analytics.
- `frontend/components/chat-workspace.tsx` shows the chat surface, suggested prompts, confidence indicators, and citations panel.
- `frontend/components/upload-form.tsx` captures richer document intake metadata before ingestion.

## Local setup
### 1. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
=
```

### 2. Frontend
```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

### 3. Docker Compose
```bash
docker-compose up --build
```

## Environment variables
### Backend
- `SECRET_KEY`
- `DATABASE_URL`
- `OPENAI_API_KEY`
- `OPENAI_CHAT_MODEL`
- `OPENAI_EMBEDDING_MODEL`
- `PINECONE_API_KEY`
- `PINECONE_INDEX_NAME`
- `PINECONE_CLOUD`
- `PINECONE_REGION`
- `LANGSMITH_API_KEY`
- `LANGSMITH_PROJECT`
- `LANGCHAIN_TRACING_V2`
- `FRONTEND_URL`
- `UPLOAD_DIR`

### Frontend
- `NEXT_PUBLIC_API_BASE_URL`

## Seed data
Seed users are defined in [seed_data.py](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/backend/app/data/seed_data.py:1).

Default seed accounts:
- `admin@example.com` / `Admin123!`
- `hr@example.com` / `Hr123456!`
- `engineer@example.com` / `Eng123456!`
- `sales@example.com` / `Sales123!`

Run the seed script after the database tables exist:
```bash
cd backend
python -m app.data.seed_data
```

## Sample metadata and test content
- Metadata manifest: [sample_document_metadata.json](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/backend/app/data/sample_document_metadata.json:1)
- Sample text documents:
  - [hr_policy.txt](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/backend/app/data/sample_docs/hr_policy.txt:1)
  - [engineering_standards.txt](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/backend/app/data/sample_docs/engineering_standards.txt:1)
  - [sales_playbook.txt](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/backend/app/data/sample_docs/sales_playbook.txt:1)

## Core workflow
1. User signs up or logs in and receives a JWT token.
2. User uploads a document with allowed roles and department metadata.
   Extra metadata such as document kind and source label help the library feel operational instead of generic.
3. Backend stores the file, saves metadata in PostgreSQL, parses content, chunks text, generates embeddings, and indexes vectors in Pinecone.
4. During chat, the backend filters retrieval by `allowed_roles` so the user only gets approved chunks.
5. The answer, citations, confidence score, chat history, feedback, and audit events are stored in PostgreSQL.
6. Admin users can review dashboard stats and low-confidence questions.
7. Evaluation endpoint can be used to monitor answer quality and tracing configuration.

## API routes
See [API_ROUTES.md](/d:/MY%20COURSES/LLM/Enterprise%20Knowledge%20Assistant/API_ROUTES.md:1).

## Notes
- The backend currently creates database tables on startup for simplicity. In a larger team setup, replace this with Alembic migrations.
- The evaluation endpoint is intentionally lightweight so the project stays easy to understand; it exposes the right structure and tracing integration while leaving room for deeper benchmark datasets later.
- Pinecone and OpenAI calls require valid credentials before document ingestion and chat can run successfully.
