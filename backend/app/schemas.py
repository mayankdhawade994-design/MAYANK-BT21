from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth ---
class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    created_at: datetime


class AuthResponse(BaseModel):
    message: str
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Documents ---
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    original_filename: str
    file_type: str
    subject: str
    page_count: int
    chunk_count: int
    status: str
    created_at: datetime

# --- Chat / RAG ---
class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=4000)
    level: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    document_id: Optional[int] = None
    session_id: str = Field(default="default", max_length=64)
    mode: str = Field(default="auto", pattern="^(auto|document_only|general)$")


class SourceReference(BaseModel):
    document_id: int
    document_name: str
    page_number: int
    chunk_index: int
    score: float
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    simple_definition: str
    detailed_explanation: str
    real_world_example: str
    keywords: List[str]
    related_questions: List[str]
    answer_mode: str  # document_based | general_knowledge
    sources: List[SourceReference]
    level: str
    llm_mode: str


class ChatHistoryItem(BaseModel):
    id: int
    session_id: str
    role: str
    content: str
    level: str
    answer_mode: str
    sources: List[Dict[str, Any]]
    keywords: List[str]
    created_at: datetime


# --- Word Meaning / Smart Dictionary ---
class ExplainWordRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=120)
    context: Optional[str] = None
    action: str = Field(
        default="explain",
        pattern="^(explain|hindi|example|related)$",
    )


class ExplainWordResponse(BaseModel):
    word: str
    meaning: str
    simple_explanation: str
    example: str
    hindi_explanation: str
    related_terms: List[str]
    category: str


class VocabularyCreateRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=120)
    meaning: str
    simple_explanation: str
    example: str
    related_terms: List[str] = []


class VocabularyResponse(BaseModel):
    id: int
    word: str
    meaning: str
    simple_explanation: str
    example: str
    related_terms: List[str]
    created_at: datetime


# --- Mind Map ---
class MindMapRequest(BaseModel):
    topic: Optional[str] = None
    document_id: Optional[int] = None
    source_text: Optional[str] = None


class MindMapNodeData(BaseModel):
    id: str
    label: str
    description: str
    color: str
    depth: int
    parent_id: Optional[str] = None
    children_ids: List[str] = []


class MindMapResponse(BaseModel):
    title: str
    source_type: str  # document | topic | text
    nodes: List[MindMapNodeData]
    sources: List[SourceReference] = []


# --- Smart Points ---
class SmartPointsRequest(BaseModel):
    topic: Optional[str] = None
    document_id: Optional[int] = None
    source_text: Optional[str] = None
    format_type: str = Field(
        default="detailed",
        pattern="^(quick|detailed|exam)$",
    )
    document_based: bool = True


class SmartPointsResponse(BaseModel):
    topic: str
    format_type: str
    grounding_mode: str
    definition: str
    important_points: List[str]
    key_features: List[str]
    working_process: List[str]
    advantages: List[str]
    disadvantages: List[str]
    applications: List[str]
    examples: List[str]
    important_keywords: List[str]
    short_revision_notes: str
    exam_answers: Optional[Dict[str, List[Dict[str, str]]]] = None
    sources: List[SourceReference] = []


# --- Quiz Generator ---
class QuizRequest(BaseModel):
    topic: Optional[str] = None
    document_id: Optional[int] = None
    difficulty: str = Field(default="medium", pattern="^(easy|medium|advanced)$")
    question_count: int = Field(default=6, ge=3, le=15)


class QuizQuestion(BaseModel):
    id: int
    type: str  # mcq | true_false | fill_blank | short_answer | interview
    question: str
    options: Optional[List[str]] = None
    correct_answer: str
    explanation: str


class QuizResponse(BaseModel):
    topic: str
    difficulty: str
    grounding_mode: str
    questions: List[QuizQuestion]
    sources: List[SourceReference] = []


class QuizSubmitRequest(BaseModel):
    topic: str
    difficulty: str
    total_questions: int
    score: int


# --- Bookmarks & Progress ---
class BookmarkCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    category: str = Field(..., min_length=1, max_length=80)
    content: str = Field(..., min_length=1)


class BookmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    content: str
    created_at: datetime

class ProgressMarkRequest(BaseModel):
    category: str = Field(..., min_length=1, max_length=80)
    topic: str = Field(..., min_length=1, max_length=150)
    completed: bool = True
