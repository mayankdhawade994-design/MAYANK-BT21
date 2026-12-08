import uuid
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Document, DocumentChunk, User
from app.schemas import DocumentResponse
from app.security import get_current_user
from app.services.document_processor import extract_document_chunks
from app.services.vector_store import UserVectorStore

router = APIRouter(prefix="/api", tags=["Documents"])

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}


@router.post("/upload", response_model=List[DocumentResponse], status_code=status.HTTP_201_CREATED)
async def upload_documents(
    files: List[UploadFile] = File(...),
    subject: str = Form(default="General"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="Please select at least one file to upload.")

    user_upload_dir = settings.upload_path / f"user_{current_user.id}"
    user_upload_dir.mkdir(parents=True, exist_ok=True)
    vector_store = UserVectorStore(current_user.id)

    uploaded_docs: List[Document] = []

    for upload in files:
        orig_name = upload.filename or "untitled.txt"
        ext = orig_name.rsplit(".", 1)[-1].lower() if "." in orig_name else ""
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{orig_name}'. Only PDF, DOCX, and TXT are allowed.",
            )

        safe_name = f"{uuid.uuid4().hex}_{Path(orig_name).name}"
        dest_path = user_upload_dir / safe_name

        content_bytes = await upload.read()
        if not content_bytes:
            raise HTTPException(status_code=400, detail=f"File '{orig_name}' is empty.")

        dest_path.write_bytes(content_bytes)

        try:
            page_count, extracted_chunks = extract_document_chunks(dest_path, ext)
        except Exception as exc:
            dest_path.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail=f"Failed to parse '{orig_name}': {exc}")

        if not extracted_chunks:
            dest_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=400,
                detail=f"No readable text could be extracted from '{orig_name}'.",
            )

        doc = Document(
            user_id=current_user.id,
            filename=safe_name,
            original_filename=orig_name,
            file_type=ext,
            subject=subject.strip() or "General",
            storage_path=str(dest_path),
            page_count=page_count,
            chunk_count=len(extracted_chunks),
            status="ready",
        )
        db.add(doc)
        db.flush()

        chunk_payload = []
        for ch in extracted_chunks:
            db.add(
                DocumentChunk(
                    document_id=doc.id,
                    user_id=current_user.id,
                    chunk_index=ch.chunk_index,
                    page_number=ch.page_number,
                    content=ch.content,
                )
            )
            chunk_payload.append(
                {
                    "chunk_index": ch.chunk_index,
                    "page_number": ch.page_number,
                    "content": ch.content,
                }
            )

        vector_store.add_chunks(
            document_id=doc.id,
            document_name=orig_name,
            chunks=chunk_payload,
        )
        uploaded_docs.append(doc)

    db.commit()
    for doc in uploaded_docs:
        db.refresh(doc)

    return [DocumentResponse.model_validate(d) for d in uploaded_docs]


@router.get("/documents", response_model=List[DocumentResponse])
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    docs = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    return [DocumentResponse.model_validate(d) for d in docs]


@router.delete("/documents/{doc_id}")
def delete_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(Document)
        .filter(Document.id == doc_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    Path(doc.storage_path).unlink(missing_ok=True)
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted"}
