from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    Bookmark,
    ChatMessage,
    Document,
    LearningProgress,
    QuizAttempt,
    User,
    VocabularyItem,
)
from app.schemas import BookmarkCreateRequest, BookmarkResponse, ProgressMarkRequest
from app.security import get_current_user

router = APIRouter(prefix="/api", tags=["Progress & Bookmarks"])


@router.get("/progress")
def get_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    docs_count = db.query(Document).filter(Document.user_id == current_user.id).count()
    chats_count = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id, ChatMessage.role == "user")
        .count()
    )
    vocab_count = db.query(VocabularyItem).filter(VocabularyItem.user_id == current_user.id).count()
    bookmarks_count = db.query(Bookmark).filter(Bookmark.user_id == current_user.id).count()

    quizzes = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.desc())
        .all()
    )
    avg_quiz_score = (
        round(sum(q.percentage for q in quizzes) / len(quizzes), 1)
        if quizzes
        else 0.0
    )

    completed_topics = (
        db.query(LearningProgress)
        .filter(LearningProgress.user_id == current_user.id, LearningProgress.completed == True)  # noqa: E712
        .order_by(LearningProgress.updated_at.desc())
        .all()
    )

    return {
        "summary": {
            "documents_uploaded": docs_count,
            "questions_asked": chats_count,
            "vocabulary_saved": vocab_count,
            "bookmarks_saved": bookmarks_count,
            "quizzes_taken": len(quizzes),
            "average_quiz_score": avg_quiz_score,
            "topics_completed": len(completed_topics),
        },
        "completed_topics": [
            {
                "id": t.id,
                "category": t.category,
                "topic": t.topic,
                "updated_at": t.updated_at,
            }
            for t in completed_topics
        ],
        "recent_quizzes": [
            {
                "id": q.id,
                "topic": q.topic,
                "difficulty": q.difficulty,
                "score": q.score,
                "total_questions": q.total_questions,
                "percentage": q.percentage,
                "created_at": q.created_at,
            }
            for q in quizzes[:10]
        ],
    }


@router.post("/progress")
def mark_topic_progress(
    payload: ProgressMarkRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(LearningProgress)
        .filter(
            LearningProgress.user_id == current_user.id,
            LearningProgress.category == payload.category,
            LearningProgress.topic == payload.topic,
        )
        .first()
    )
    if existing:
        existing.completed = payload.completed
    else:
        existing = LearningProgress(
            user_id=current_user.id,
            category=payload.category,
            topic=payload.topic,
            completed=payload.completed,
        )
        db.add(existing)
    db.commit()
    return {"message": "Progress updated", "topic": payload.topic, "completed": payload.completed}


@router.get("/bookmarks", response_model=List[BookmarkResponse])
def list_bookmarks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Bookmark)
        .filter(Bookmark.user_id == current_user.id)
        .order_by(Bookmark.created_at.desc())
        .all()
    )
    return [BookmarkResponse.model_validate(r) for r in rows]


@router.post("/bookmarks", response_model=BookmarkResponse)
def create_bookmark(
    payload: BookmarkCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bm = Bookmark(
        user_id=current_user.id,
        title=payload.title,
        category=payload.category,
        content=payload.content,
    )
    db.add(bm)
    db.commit()
    db.refresh(bm)
    return BookmarkResponse.model_validate(bm)


@router.delete("/bookmarks/{bookmark_id}")
def delete_bookmark(
    bookmark_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bm = (
        db.query(Bookmark)
        .filter(Bookmark.id == bookmark_id, Bookmark.user_id == current_user.id)
        .first()
    )
    if not bm:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    db.delete(bm)
    db.commit()
    return {"message": "Bookmark removed"}
