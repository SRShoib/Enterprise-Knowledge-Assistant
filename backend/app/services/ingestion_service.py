from datetime import datetime
from pathlib import Path

from fastapi import HTTPException, status
from docx import Document as DocxDocument
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_core.documents import Document as LCDocument
from pypdf import PdfReader
from sqlalchemy.orm import Session

from app.integrations.openai_client import get_embeddings_model
from app.integrations.pinecone_client import get_pinecone_index
from app.models.document import Document, DocumentStatus
from app.services.audit_service import audit_service


class IngestionService:
    def extract_text(self, file_path: str) -> str:
        suffix = Path(file_path).suffix.lower()

        if suffix == ".pdf":
            reader = PdfReader(file_path)
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        if suffix == ".docx":
            doc = DocxDocument(file_path)
            return "\n".join(paragraph.text for paragraph in doc.paragraphs)
        if suffix == ".txt":
            return Path(file_path).read_text(encoding="utf-8", errors="ignore")

        raise ValueError("Unsupported file type for ingestion.")

    def chunk_document(self, content: str, document: Document) -> list[LCDocument]:
        splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=150)
        chunks = splitter.split_text(content)

        return [
            LCDocument(
                page_content=chunk,
                metadata={
                    "document_id": str(document.id),
                    "title": document.title,
                    "department": document.department,
                    "allowed_roles": document.allowed_roles,
                    "chunk_id": f"{document.id}-{index}",
                    "source": document.original_filename,
                },
            )
            for index, chunk in enumerate(chunks)
        ]

    def ingest_document(self, db: Session, document: Document, user_id: int) -> Document:
        document.status = DocumentStatus.PROCESSING
        db.commit()
        db.refresh(document)

        try:
            content = self.extract_text(document.file_path)
            if not content.strip():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="The uploaded document does not contain extractable text.",
                )

            chunks = self.chunk_document(content, document)
            embeddings = get_embeddings_model()
            index = get_pinecone_index()

            chunk_embeddings = embeddings.embed_documents(
                [chunk.page_content for chunk in chunks]
            )
            vectors = [
                {
                    "id": chunk.metadata["chunk_id"],
                    "values": embedding,
                    "metadata": {
                        **chunk.metadata,
                        "text": chunk.page_content,
                    },
                }
                for chunk, embedding in zip(chunks, chunk_embeddings)
            ]

            if vectors:
                index.upsert(vectors=vectors, namespace=document.pinecone_namespace)

            document.chunk_count = len(chunks)
            document.status = DocumentStatus.PROCESSED
            document.last_ingested_at = datetime.utcnow()
            if not document.summary:
                document.summary = content[:350]
            db.commit()
            db.refresh(document)
        except Exception:
            db.rollback()
            stored = db.get(Document, document.id)
            if stored:
                stored.status = DocumentStatus.FAILED
                db.commit()
            raise

        audit_service.log_action(
            db=db,
            action="document_ingested",
            resource_type="document",
            resource_id=str(document.id),
            user_id=user_id,
            details=f"Chunks indexed: {document.chunk_count}",
        )
        return document


ingestion_service = IngestionService()
