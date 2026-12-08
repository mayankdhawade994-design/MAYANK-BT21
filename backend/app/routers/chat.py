import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import ChatMessage, Document, User
from app.schemas import ChatHistoryItem, ChatRequest, ChatResponse
from app.security import get_current_user
from app.services.rag_service import answer_question

router = APIRouter(prefix="/api", tags=["RAG Chatbot"])


@router.post("/chat", response_model=ChatResponse)
def chat_with_tutor(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.document_id is not None:
        doc = (
            db.query(Document)
            .filter(Document.id == payload.document_id, Document.user_id == current_user.id)
            .first()
        )
        if not doc:
            raise HTTPException(status_code=404, detail="Selected document not found")

    # Save user message
    user_msg = ChatMessage(
        user_id=current_user.id,
        session_id=payload.session_id,
        role="user",
        content=payload.question,
        level=payload.level,
        answer_mode="user_query",
    )
    db.add(user_msg)

    result = answer_question(
        user_id=current_user.id,
        question=payload.question,
        level=payload.level,
        document_id=payload.document_id,
        mode=payload.mode,
    )

    assistant_msg = ChatMessage(
        user_id=current_user.id,
        session_id=payload.session_id,
        role="assistant",
        content=result["answer"],
        level=payload.level,
        answer_mode=result["answer_mode"],
        sources_json=json.dumps(result["sources"]),
        keywords_json=json.dumps(result["keywords"]),
    )
    db.add(assistant_msg)
    db.commit()

    return ChatResponse(**result)


@router.get("/chat/history", response_model=List[ChatHistoryItem])
def get_chat_history(
    limit: int = 40,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.desc())
        .limit(min(limit, 100))
        .all()
    )
    rows.reverse()
    return [
        ChatHistoryItem(
            id=r.id,
            session_id=r.session_id,
            role=r.role,
            content=r.content,
            level=r.level,
            answer_mode=r.answer_mode,
            sources=json.loads(r.sources_json or "[]"),
            keywords=json.loads(r.keywords_json or "[]"),
            created_at=r.created_at,
        )
        for r in rows
    ]
