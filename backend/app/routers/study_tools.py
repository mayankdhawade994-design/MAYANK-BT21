import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Document, QuizAttempt, User, VocabularyItem
from app.schemas import (
    ExplainWordRequest,
    ExplainWordResponse,
    MindMapRequest,
    MindMapResponse,
    QuizRequest,
    QuizResponse,
    QuizSubmitRequest,
    SmartPointsRequest,
    SmartPointsResponse,
    VocabularyCreateRequest,
    VocabularyResponse,
)
from app.security import get_current_user
from app.services.dictionary_service import explain_technical_word
from app.services.mindmap_service import generate_mindmap
from app.services.quiz_service import generate_quiz
from app.services.smart_points_service import generate_smart_points

router = APIRouter(prefix="/api", tags=["AI Study Tools"])


def _verify_doc_ownership(db: Session, user_id: int, document_id: int | None):
    if document_id is None:
        return
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == user_id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Selected document not found")


@router.post("/explain-word", response_model=ExplainWordResponse)
def explain_word(
    payload: ExplainWordRequest,
    current_user: User = Depends(get_current_user),
):
    result = explain_technical_word(word=payload.word, context=payload.context)
    return ExplainWordResponse(**result)


@router.post("/vocabulary", response_model=VocabularyResponse)
def add_to_vocabulary(
    payload: VocabularyCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = VocabularyItem(
        user_id=current_user.id,
        word=payload.word.strip(),
        meaning=payload.meaning,
        simple_explanation=payload.simple_explanation,
        example=payload.example,
        related_terms_json=json.dumps(payload.related_terms),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return VocabularyResponse(
        id=item.id,
        word=item.word,
        meaning=item.meaning,
        simple_explanation=item.simple_explanation,
        example=item.example,
        related_terms=json.loads(item.related_terms_json or "[]"),
        created_at=item.created_at,
    )


@router.get("/vocabulary", response_model=List[VocabularyResponse])
def list_vocabulary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(VocabularyItem)
        .filter(VocabularyItem.user_id == current_user.id)
        .order_by(VocabularyItem.created_at.desc())
        .all()
    )
    return [
        VocabularyResponse(
            id=i.id,
            word=i.word,
            meaning=i.meaning,
            simple_explanation=i.simple_explanation,
            example=i.example,
            related_terms=json.loads(i.related_terms_json or "[]"),
            created_at=i.created_at,
        )
        for i in items
    ]


@router.post("/generate-mindmap", response_model=MindMapResponse)
def create_mindmap(
    payload: MindMapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _verify_doc_ownership(db, current_user.id, payload.document_id)
    result = generate_mindmap(
        user_id=current_user.id,
        topic=payload.topic,
        document_id=payload.document_id,
        source_text=payload.source_text,
    )
    return MindMapResponse(**result)


@router.post("/generate-smart-points", response_model=SmartPointsResponse)
def create_smart_points(
    payload: SmartPointsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _verify_doc_ownership(db, current_user.id, payload.document_id)
    result = generate_smart_points(
        user_id=current_user.id,
        topic=payload.topic,
        document_id=payload.document_id,
        source_text=payload.source_text,
        format_type=payload.format_type,
        document_based=payload.document_based,
    )
    return SmartPointsResponse(**result)


@router.post("/generate-quiz", response_model=QuizResponse)
def create_quiz(
    payload: QuizRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _verify_doc_ownership(db, current_user.id, payload.document_id)
    result = generate_quiz(
        user_id=current_user.id,
        topic=payload.topic,
        document_id=payload.document_id,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
    )
    return QuizResponse(**result)


@router.post("/quiz/submit")
def submit_quiz(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pct = round((payload.score / max(payload.total_questions, 1)) * 100.0, 1)
    attempt = QuizAttempt(
        user_id=current_user.id,
        topic=payload.topic,
        difficulty=payload.difficulty,
        total_questions=payload.total_questions,
        score=payload.score,
        percentage=pct,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return {
        "id": attempt.id,
        "score": attempt.score,
        "total_questions": attempt.total_questions,
        "percentage": attempt.percentage,
        "message": "Quiz result saved to your progress tracker!",
    }
