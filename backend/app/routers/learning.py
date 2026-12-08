from fastapi import APIRouter
from app.services.learning_catalog import AI_ML_TOPICS, LLM_TOPICS, PROGRAMMING_LANGUAGES

router = APIRouter(prefix="/api/learning", tags=["Learning Catalog"])


@router.get("/catalog")
def get_learning_catalog():
    return {
        "programming_languages": PROGRAMMING_LANGUAGES,
        "ai_ml": AI_ML_TOPICS,
        "llms": LLM_TOPICS,
    }
