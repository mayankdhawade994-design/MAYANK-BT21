import re
from typing import Any, Dict, List, Optional
from app.services.llm_client import call_llm, extract_json_object, get_active_llm_provider
from app.services.vector_store import UserVectorStore


def generate_smart_points(
    user_id: int,
    topic: Optional[str] = None,
    document_id: Optional[int] = None,
    source_text: Optional[str] = None,
    format_type: str = "detailed",
    document_based: bool = True,
) -> Dict[str, Any]:
    vector_store = UserVectorStore(user_id)
    hits: List[Dict[str, Any]] = []
    query = topic or (source_text[:120] if source_text else "summary key points definitions")

    if document_based:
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

    effective_topic = (topic or (hits[0]["document_name"] if hits else "Study Topic")).strip()
    grounding_mode = "document_based" if hits else "general_knowledge"
    context = "\n".join(h["content"] for h in hits) if hits else (source_text or "")

    if get_active_llm_provider() != "local":
        format_instruction = {
            "quick": "Keep every point ultra-concise (1 short sentence per bullet) for rapid revision.",
            "detailed": "Provide thorough, student-friendly explanations with clear technical depth.",
            "exam": "Focus on university/technical exam readiness and include structured 2-mark, 4-mark, and 6-mark answers.",
        }[format_type]
        system_prompt = (
            "You are SmartLearn AI's Smart Points Generator. "
            f"{format_instruction} "
            "Respond ONLY with valid JSON containing keys: "
            "definition (string), important_points (list of 4-5 strings), key_features (list of 4 strings), "
            "working_process (list of 4 steps), advantages (list of 3 strings), disadvantages (list of 3 strings), "
            "applications (list of 3 strings), examples (list of 2 strings), important_keywords (list of 5 strings), "
            "short_revision_notes (string). "
            'If format is exam, also include exam_answers: {"two_marks": [{"q": "...", "a": "..."}], '
            '"four_marks": [{"q": "...", "a": "..."}], "six_marks": [{"q": "...", "a": "..."}]}.'
        )
        raw = call_llm(system_prompt, f"Topic: {effective_topic}\nNotes:\n{context[:3500]}", temperature=0.3)
        parsed = extract_json_object(raw)
        if parsed and "definition" in parsed:
            return {
                "topic": effective_topic,
                "format_type": format_type,
                "grounding_mode": grounding_mode,
                "definition": str(parsed.get("definition", "")),
                "important_points": list(parsed.get("important_points", [])),
                "key_features": list(parsed.get("key_features", [])),
                "working_process": list(parsed.get("working_process", [])),
                "advantages": list(parsed.get("advantages", [])),
                "disadvantages": list(parsed.get("disadvantages", [])),
                "applications": list(parsed.get("applications", [])),
                "examples": list(parsed.get("examples", [])),
                "important_keywords": list(parsed.get("important_keywords", [])),
                "short_revision_notes": str(parsed.get("short_revision_notes", "")),
                "exam_answers": parsed.get("exam_answers") if format_type == "exam" else None,
                "sources": sources,
            }

    # Grounded deterministic synthesis from uploaded notes or general topic
    sentences = [
        s.strip()
        for s in re.split(r"(?<=[.!?])\s+", context)
        if len(s.strip()) > 25
    ] if context else []

    if sentences:
        definition = sentences[0]
        important_points = sentences[1:5] or [sentences[0]]
        if format_type == "quick":
            important_points = [s[:110] + ("..." if len(s) > 110 else "") for s in important_points]
        key_features = [f"Core concept from notes: {s[:120]}" for s in sentences[:4]]
        working_process = [
            f"Step {idx + 1}: {s[:130]}" for idx, s in enumerate(sentences[:4])
        ]
        short_revision = " ".join(sentences[:3])
    else:
        definition = f"{effective_topic} is a fundamental Computer Science and AI concept focused on solving structured computational or learning problems."
        important_points = [
            f"{effective_topic} provides a systematic framework for processing data or solving problems.",
            f"Understanding the core building blocks of {effective_topic} is essential for technical interviews and exams.",
            f"It connects theory with practical software and AI engineering workflows.",
            f"Choosing the right parameters and trade-offs determines real-world performance.",
        ]
        if format_type == "quick":
            important_points = [p.split(".")[0] + "." for p in important_points]
        key_features = [
            "Modular and structured design",
            "Scalable across real-world datasets",
            "Clear separation of inputs, processing, and outputs",
            "Widely supported in modern Python & AI toolchains",
        ]
        working_process = [
            f"Step 1: Define the problem and prepare inputs for {effective_topic}.",
            "Step 2: Apply the core algorithm, model, or architecture.",
            "Step 3: Optimize parameters and validate intermediate results.",
            "Step 4: Evaluate final output accuracy and deploy.",
        ]
        short_revision = (
            f"Quick Revision: {effective_topic} transforms structured inputs into reliable outputs. "
            "Focus on its definition, workflow steps, advantages, and practical applications for exams."
        )

    exam_answers = None
    if format_type == "exam":
        exam_answers = {
            "two_marks": [
                {
                    "q": f"Define {effective_topic}.",
                    "a": definition,
                },
                {
                    "q": f"List two key applications of {effective_topic}.",
                    "a": f"1) Automated intelligent systems and analytics. 2) Modern software and AI learning pipelines.",
                },
            ],
            "four_marks": [
                {
                    "q": f"Explain the working process and key features of {effective_topic}.",
                    "a": " ".join(working_process) + " Key features include: " + "; ".join(key_features[:3]) + ".",
                }
            ],
            "six_marks": [
                {
                    "q": f"Discuss {effective_topic} in detail along with its advantages, limitations, and real-world applications.",
                    "a": (
                        f"Definition: {definition}\n"
                        f"Working Process: {' -> '.join(working_process)}\n"
                        "Advantages: Improves efficiency, accuracy, and scalability.\n"
                        "Limitations: Requires quality data, careful tuning, and validation."
                    ),
                }
            ],
        }

    return {
        "topic": effective_topic,
        "format_type": format_type,
        "grounding_mode": grounding_mode,
        "definition": definition,
        "important_points": important_points,
        "key_features": key_features,
        "working_process": working_process,
        "advantages": [
            "Improves conceptual clarity and system performance",
            "Scales well to real-world engineering problems",
            "Supports modular testing and evaluation",
        ],
        "disadvantages": [
            "May require careful hyperparameter or configuration tuning",
            "Performance depends on input data quality",
            "Can incur computational overhead on large workloads",
        ],
        "applications": [
            "Intelligent Tutoring & Educational Platforms",
            "Software Engineering & Backend Automation",
            "Data Science, AI & Decision Support Systems",
        ],
        "examples": [
            f"Applying {effective_topic} in a Python + FastAPI project.",
            f"Using {effective_topic} to solve a real-world student or industry dataset.",
        ],
        "important_keywords": [effective_topic, "Architecture", "Algorithm", "Evaluation", "Optimization"],
        "short_revision_notes": short_revision,
        "exam_answers": exam_answers,
        "sources": sources,
    }
