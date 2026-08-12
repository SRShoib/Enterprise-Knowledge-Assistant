# API Route Summary

## Authentication
- `POST /api/v1/auth/signup` - Register a new user with role assignment
- `POST /api/v1/auth/login` - Login and receive JWT token
- `GET /api/v1/auth/me` - Fetch current authenticated user
- `PUT /api/v1/auth/me` - Update the current user's name/email (returns a fresh token)
- `PUT /api/v1/auth/me/password` - Change the current user's password

## Documents
- `POST /api/v1/documents/upload` - Upload, save metadata, parse, chunk, embed, and index a document
- `GET /api/v1/documents` - List documents visible to the current user

## Chat
- `POST /api/v1/chat` - Ask a question, retrieve role-allowed chunks, generate grounded answer with citations
- `GET /api/v1/chat/history` - Fetch current user's chat history

## Feedback
- `POST /api/v1/feedback` - Save user feedback for a chat answer

## Admin
- `GET /api/v1/admin/dashboard` - Dashboard stats for admins only

## Evaluation
- `POST /api/v1/evaluation/ragas` - Run a lightweight RAGAS-style evaluation for admins only

## Utility
- `GET /health` - Health check endpoint

