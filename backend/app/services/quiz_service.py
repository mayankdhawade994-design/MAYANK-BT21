import re
from typing import Any, Dict, List, Optional
from app.services.llm_client import call_llm, extract_json_object, get_active_llm_provider
from app.services.vector_store import UserVectorStore


def generate_quiz(
    user_id: int,
    topic: Optional[str] = None,
    document_id: Optional[int] = None,
    difficulty: str = "medium",
    question_count: int = 6,
) -> Dict[str, Any]:
    vector_store = UserVectorStore(user_id)
    query = topic or "key concepts definitions mechanisms examples"
    hits = vector_store.search(query=query, top_k=6, document_id=document_id, min_score=0.05)

    sources = [
        {
            "document_id": h["document_id"],
            "document_name": h["document_name"],
            "page_number": h["page_number"],
            "chunk_index": h["chunk_index"],
            "score": h["score"],
            "excerpt": h["content"][:220],
        }
        for h in hits
    ]

    effective_topic = (topic or (hits[0]["document_name"] if hits else "Machine Learning & RAG")).strip()
    grounding_mode = "document_based" if hits else "general_knowledge"
    context = "\n".join(h["content"] for h in hits)

    if get_active_llm_provider() != "local":
        system_prompt = (
            "You are SmartLearn AI's Quiz Generator. "
            f"Generate {question_count} questions at '{difficulty}' difficulty covering a mix of: "
            "mcq, true_false, fill_blank, short_answer, and interview. "
            "Respond ONLY with valid JSON: "
            '{"questions": [{"id": 1, "type": "mcq|true_false|fill_blank|short_answer|interview", '
            '"question": "...", "options": ["A", "B", "C", "D"] (for mcq/true_false, else null), '
            '"correct_answer": "...", "explanation": "..."}]}.'
        )
        user_prompt = f"Topic: {effective_topic}\nStudy Notes Context:\n{context[:3500]}"
        raw = call_llm(system_prompt, user_prompt, temperature=0.35)
        parsed = extract_json_object(raw)
        if parsed and isinstance(parsed.get("questions"), list) and parsed["questions"]:
            return {
                "topic": effective_topic,
                "difficulty": difficulty,
                "grounding_mode": grounding_mode,
                "questions": parsed["questions"][:question_count],
                "sources": sources,
            }

    # Deterministic grounded quiz builder (includes all 5 required question types)
    note_snippet = ""
    if hits:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", context) if len(s.strip()) > 30]
        if sentences:
            note_snippet = sentences[0]

    base_questions: List[Dict[str, Any]] = [
        {
            "id": 1,
            "type": "mcq",
            "question": (
                f"According to your notes on {effective_topic}, which statement is most accurate?"
                if note_snippet
                else f"Which of the following best describes {effective_topic}?"
            ),
            "options": [
                note_snippet[:110] if note_snippet else f"{effective_topic} enables structured, data-driven problem solving in CS/AI.",
                f"{effective_topic} is exclusively a hardware voltage specification.",
                f"{effective_topic} cannot be used in modern software applications.",
                "None of the above.",
            ],
            "correct_answer": (
                note_snippet[:110]
                if note_snippet
                else f"{effective_topic} enables structured, data-driven problem solving in CS/AI."
            ),
            "explanation": (
                f"Directly supported by {hits[0]['document_name']} (Page {hits[0]['page_number']})."
                if hits
                else f"{effective_topic} is a core Computer Science / AI concept used in modern intelligent systems."
            ),
        },
        {
            "id": 2,
            "type": "true_false",
            "question": f"True or False: Understanding {effective_topic} helps in building scalable, accurate intelligent or software systems.",
            "options": ["True", "False"],
            "correct_answer": "True",
            "explanation": f"{effective_topic} is foundational for designing reliable systems and passing technical assessments.",
        },
        {
            "id": 3,
            "type": "fill_blank",
            "question": f"Fill in the blank: In Retrieval-Augmented Generation (RAG), documents are converted into numerical ______ stored in a vector database.",
            "options": None,
            "correct_answer": "embeddings",
            "explanation": "Embeddings capture semantic meaning as dense vectors so FAISS or ChromaDB can perform similarity search.",
        },
        {
            "id": 4,
            "type": "mcq",
            "question": f"At the {difficulty} level, what is a key step when applying {effective_topic} in practice?",
            "options": [
                "Evaluating results and validating against unseen test cases",
                "Skipping data preprocessing completely",
                "Hardcoding all outputs without testing",
                "Ignoring error handling and edge cases",
            ],
            "correct_answer": "Evaluating results and validating against unseen test cases",
            "explanation": "Proper evaluation and validation ensure reliability and prevent overfitting or runtime bugs.",
        },
        {
            "id": 5,
            "type": "short_answer",
            "question": f"Short Answer: Briefly explain the core purpose of {effective_topic} in 1-2 sentences.",
            "options": None,
            "correct_answer": note_snippet or f"{effective_topic} solves complex problems systematically using structured algorithms, data representations, or neural models.",
            "explanation": f"A strong short answer defines {effective_topic} clearly and mentions how it works or where it is applied.",
        },
        {
            "id": 6,
            "type": "interview",
            "question": f"Technical Interview Question: What trade-offs or limitations should an engineer consider when implementing {effective_topic}?",
            "options": None,
            "correct_answer": "Consider computational cost, data quality, latency, scalability, and proper evaluation metrics.",
            "explanation": "Interviewers look for awareness of real-world trade-offs such as accuracy vs latency and memory/compute constraints.",
        },
        {
            "id": 7,
            "type": "mcq",
            "question": "Which Python library is commonly used in FastAPI RAG backends for fast vector similarity search?",
            "options": ["FAISS", "Matplotlib", "BeautifulSoup", "Tkinter"],
            "correct_answer": "FAISS",
            "explanation": "FAISS (Facebook AI Similarity Search) indexes dense vectors for fast nearest-neighbor retrieval.",
        },
        {
            "id": 8,
            "type": "true_false",
            "question": "True or False: Tokenization happens before an LLM maps text into token IDs and embeddings.",
            "options": ["True", "False"],
            "correct_answer": "True",
            "explanation": "Raw text is first split into tokens, mapped to vocabulary IDs, and then looked up in the embedding matrix.",
        },
    ]

    return {
        "topic": effective_topic,
        "difficulty": difficulty,
        "grounding_mode": grounding_mode,
        "questions": base_questions[:question_count],
        "sources": sources,
    }
