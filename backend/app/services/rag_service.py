import json
import re
from typing import Any, Dict, List, Optional
from app.services.llm_client import call_llm, extract_json_object, get_active_llm_provider
from app.services.vector_store import UserVectorStore

# Built-in curated CS/AI/ML/LLM knowledge snippets for zero-key general knowledge mode
CURATED_CS_KNOWLEDGE: Dict[str, Dict[str, str]] = {
    "machine learning": {
        "simple": "Machine Learning (ML) is a way for computers to learn patterns from examples and data instead of following fixed, hand-written rules.",
        "detailed": "Machine Learning is a branch of Artificial Intelligence where algorithms build mathematical models from training data to make predictions or decisions. It spans Supervised Learning (labeled data for classification/regression), Unsupervised Learning (clustering/dimensionality reduction on unlabeled data), and Reinforcement Learning (learning through rewards).",
        "example": "A spam filter learns from thousands of labeled emails to recognize spam words and automatically move new junk mail out of your inbox.",
        "keywords": "Supervised Learning, Unsupervised Learning, Training Data, Features, Model Evaluation",
    },
    "rag": {
        "simple": "RAG (Retrieval-Augmented Generation) lets an AI look up your own notes first before writing an answer, so its response is accurate and grounded.",
        "detailed": "Retrieval-Augmented Generation (RAG) is an architecture that pairs a vector database retriever with a Large Language Model. Documents are split into chunks, converted into embeddings, and indexed. When you ask a question, semantically similar chunks are retrieved and injected into the LLM prompt so the model cites real sources and reduces hallucinations.",
        "example": "You upload a 40-page Deep Learning PDF and ask about backpropagation; SmartLearn AI retrieves page 12 from your PDF and explains it with page citations.",
        "keywords": "Embeddings, Vector Database, Semantic Search, Chunking, Grounded Generation",
    },
    "tokenization": {
        "simple": "Tokenization is the process of breaking a sentence into smaller pieces called tokens so an AI language model can read and process it.",
        "detailed": "Tokenization converts raw text into discrete units (words, subwords like BPE/WordPiece, or characters) and maps each token to a numeric ID in the model's vocabulary. Subword tokenization handles rare words cleanly without exploding vocabulary size.",
        "example": "The phrase 'SmartLearn AI' may be split into tokens ['Smart', 'Learn', ' AI'] and converted to IDs [14231, 21045, 9552].",
        "keywords": "Tokens, Vocabulary, BPE, Subword, Embeddings",
    },
    "embedding": {
        "simple": "An embedding is a list of numbers that represents the meaning of a word or sentence so computers can compare ideas mathematically.",
        "detailed": "Embeddings are dense, continuous vector representations (e.g., 384 to 1536 dimensions) produced by neural encoders. Texts with similar meanings are placed close together in vector space, enabling cosine-similarity semantic search.",
        "example": "Even though 'automobile' and 'car' use different letters, their embedding vectors point in almost the same direction.",
        "keywords": "Vector Space, Cosine Similarity, Semantic Search, Dense Vectors, Encoders",
    },
    "transformers": {
        "simple": "Transformers are a powerful AI architecture that reads all words in a sentence at once and figures out which words relate to each other.",
        "detailed": "Introduced in 2017 ('Attention Is All You Need'), the Transformer replaces sequential RNNs with Multi-Head Self-Attention and Positional Encodings. This allows massive parallelization during training and captures long-range context across thousands of tokens.",
        "example": "In 'The trophy didn't fit in the suitcase because it was too big', self-attention links 'it' directly to 'trophy'.",
        "keywords": "Self-Attention, Multi-Head Attention, Positional Encoding, Encoder, Decoder",
    },
    "api": {
        "simple": "An API (Application Programming Interface) is a messenger that lets two software programs talk to each other using agreed-upon rules.",
        "detailed": "An API defines endpoints, request formats, and response schemas so a client (such as a React frontend) can request data or actions from a backend service (such as FastAPI) over HTTP/REST using methods like GET and POST.",
        "example": "When you click 'Send' in SmartLearn AI, React sends a POST request to `/api/chat` and receives a JSON answer from FastAPI.",
        "keywords": "REST, Endpoints, HTTP, JSON, Request-Response",
    },
    "python": {
        "simple": "Python is a beginner-friendly programming language famous for its clean syntax and dominance in AI, Machine Learning, and web backends.",
        "detailed": "Python is a high-level, dynamically typed, interpreted language emphasizing readability. With libraries like NumPy, PyTorch, scikit-learn, and FastAPI, it is the primary language for modern AI engineering. Compared to Java (statically typed, compiled to JVM bytecode), Python favors rapid prototyping while Java offers strict compile-time type safety and high JVM throughput.",
        "example": "Writing `squares = [x**2 for x in range(5)]` in Python takes one readable line.",
        "keywords": "Dynamic Typing, Interpreted, List Comprehension, FastAPI, AI/ML Ecosystem",
    },
}


def _extract_keywords(text: str, extra: Optional[List[str]] = None) -> List[str]:
    candidates: List[str] = list(extra or [])
    tech_terms = [
        "Machine Learning", "Deep Learning", "Neural Networks", "Transformers",
        "Tokenization", "Embeddings", "RAG", "Vector Database", "Semantic Search",
        "Attention", "Python", "Java", "API", "SQL", "FastAPI", "Overfitting",
        "Backpropagation", "Gradient Descent", "Classification", "Regression",
    ]
    lower = text.lower()
    for term in tech_terms:
        if term.lower() in lower and term not in candidates:
            candidates.append(term)
    if not candidates:
        words = re.findall(r"\b[A-Za-z][A-Za-z0-9+#-]{3,}\b", text)
        for w in words:
            if w.lower() not in {"what", "explain", "difference", "between", "with", "that", "this", "from", "your"}:
                if w not in candidates:
                    candidates.append(w)
            if len(candidates) >= 5:
                break
    return candidates[:6]


def _find_curated_match(question: str) -> Optional[Dict[str, str]]:
    q = question.lower()
    # Special check for Python vs Java
    if "python" in q and "java" in q:
        return {
            "simple": "Python is dynamically typed and concise (great for AI/ML and rapid development), while Java is statically typed and compiled to JVM bytecode (great for large enterprise systems).",
            "detailed": "Python uses indentation, dynamic typing, and an interpreter, making code shorter and ideal for data science, AI, and FastAPI backends. Java uses curly braces, static type checking at compile time, and runs on the JVM with strong multithreading and strict OOP structure.",
            "example": "In Python: `print('Hi')` (1 line). In Java: `public class Main { public static void main(String[] args) { System.out.println(\"Hi\"); } }`.",
            "keywords": "Dynamic vs Static Typing, Interpreted vs JVM, Syntax, Performance, Use Cases",
        }
    for key, val in CURATED_CS_KNOWLEDGE.items():
        if key in q:
            return val
    return None


def answer_question(
    user_id: int,
    question: str,
    level: str = "intermediate",
    document_id: Optional[int] = None,
    mode: str = "auto",
) -> Dict[str, Any]:
    vector_store = UserVectorStore(user_id)
    hits: List[Dict[str, Any]] = []
    if mode != "general":
        hits = vector_store.search(query=question, top_k=5, document_id=document_id)

    has_docs = len(hits) > 0
    answer_mode = "document_based" if has_docs else "general_knowledge"
    provider = get_active_llm_provider()

    sources = [
        {
            "document_id": h["document_id"],
            "document_name": h["document_name"],
            "page_number": h["page_number"],
            "chunk_index": h["chunk_index"],
            "score": h["score"],
            "excerpt": h["content"][:260] + ("..." if len(h["content"]) > 260 else ""),
        }
        for h in hits
    ]

    level_guide = {
        "beginner": "Use very simple, everyday language and short sentences suitable for a complete beginner.",
        "intermediate": "Use clear technical explanations with practical examples for a CS student.",
        "advanced": "Provide a deep, rigorous technical explanation covering internals, math/trade-offs, and edge cases.",
    }[level]

    if provider != "local":
        context_block = ""
        if has_docs:
            formatted = [
                f"[Source: {h['document_name']}, Page {h['page_number']}]\n{h['content']}"
                for h in hits
            ]
            context_block = "UPLOADED STUDY NOTES:\n" + "\n\n".join(formatted)
        else:
            context_block = "No matching uploaded notes were found. Answer using general computer science knowledge."

        system_prompt = (
            "You are SmartLearn AI, an encouraging personal AI tutor for Computer Science, Programming, AI, ML, and LLMs. "
            f"{level_guide} "
            "Respond ONLY with valid JSON containing keys: "
            "answer (string), simple_definition (string), detailed_explanation (string), "
            "real_world_example (string), keywords (array of 4-6 strings), related_questions (array of 3 strings). "
            "If uploaded notes are provided, ground your answer in them accurately and never invent citations."
        )
        user_prompt = f"Question: {question}\n\n{context_block}"
        raw = call_llm(system_prompt, user_prompt, temperature=0.3)
        parsed = extract_json_object(raw)
        if parsed and "answer" in parsed:
            return {
                "answer": str(parsed.get("answer", "")),
                "simple_definition": str(parsed.get("simple_definition", "")),
                "detailed_explanation": str(parsed.get("detailed_explanation", "")),
                "real_world_example": str(parsed.get("real_world_example", "")),
                "keywords": list(parsed.get("keywords", []))[:6],
                "related_questions": list(parsed.get("related_questions", []))[:3],
                "answer_mode": answer_mode,
                "sources": sources,
                "level": level,
                "llm_mode": provider,
            }

    # Honest local RAG / general CS synthesis (never fabricates citations)
    if has_docs:
        top_excerpts = "\n\n".join(
            f"From **{h['document_name']} (Page {h['page_number']})**: {h['content']}"
            for h in hits[:3]
        )
        first_sentence = hits[0]["content"].split(".")[0].strip() + "."
        if level == "beginner":
            answer_text = (
                f"Based on your uploaded notes ({hits[0]['document_name']}, Page {hits[0]['page_number']}), "
                f"here is the simplest takeaway: {first_sentence}\n\n{top_excerpts}"
            )
        elif level == "advanced":
            answer_text = (
                f"Retrieved {len(hits)} semantically relevant passages from your uploaded notes "
                f"(top similarity {hits[0]['score']}):\n\n{top_excerpts}"
            )
        else:
            answer_text = (
                f"Here is what your uploaded study notes explain about your question:\n\n{top_excerpts}"
            )

        keywords = _extract_keywords(" ".join(h["content"] for h in hits[:2]) + " " + question)
        return {
            "answer": answer_text,
            "simple_definition": first_sentence,
            "detailed_explanation": top_excerpts,
            "real_world_example": f"Review {hits[0]['document_name']} (Page {hits[0]['page_number']}) for the full context and worked notes.",
            "keywords": keywords,
            "related_questions": [
                f"Can you summarize the key points of {hits[0]['document_name']}?",
                f"Generate a quiz from {hits[0]['document_name']}",
                f"Create a mind map for {question[:45]}",
            ],
            "answer_mode": "document_based",
            "sources": sources,
            "level": level,
            "llm_mode": "local_rag",
        }

    # General knowledge mode (no matching uploaded notes)
    curated = _find_curated_match(question)
    if curated:
        if level == "beginner":
            answer_text = f"**Simple Explanation:** {curated['simple']}\n\n**Example:** {curated['example']}"
        elif level == "advanced":
            answer_text = f"**Technical Deep Dive:** {curated['detailed']}\n\n**Practical Example:** {curated['example']}"
        else:
            answer_text = f"{curated['simple']}\n\n{curated['detailed']}\n\n**Example:** {curated['example']}"

        keywords = [k.strip() for k in curated["keywords"].split(",")]
        return {
            "answer": answer_text,
            "simple_definition": curated["simple"],
            "detailed_explanation": curated["detailed"],
            "real_world_example": curated["example"],
            "keywords": keywords,
            "related_questions": [
                f"What are the real-world applications of {keywords[0]}?",
                f"Can you give me 3 exam questions on {question[:40]}?",
                "How does this connect to Large Language Models and RAG?",
            ],
            "answer_mode": "general_knowledge",
            "sources": [],
            "level": level,
            "llm_mode": "local_knowledge",
        }

    keywords = _extract_keywords(question)
    topic_label = keywords[0] if keywords else "this topic"
    return {
        "answer": (
            f"No matching uploaded notes were found for \"{question}\", so here is a general overview: "
            f"This question relates to **{topic_label}** in Computer Science. Upload your PDF/DOCX/TXT notes in the Upload section "
            "for document-grounded answers with page citations, or configure an LLM API key in `backend/.env` for full open-ended generation."
        ),
        "simple_definition": f"General Computer Science query about {topic_label}.",
        "detailed_explanation": (
            f"To get note-grounded explanations for \"{question}\", upload your study material on the Notes Upload page. "
            "SmartLearn AI will chunk, embed, and retrieve exact passages with page references."
        ),
        "real_world_example": f"Upload a lecture PDF covering {topic_label} and ask this question again to see page-level citations.",
        "keywords": keywords,
        "related_questions": [
            "What is Machine Learning?",
            "Explain RAG.",
            "What is tokenization?",
        ],
        "answer_mode": "general_knowledge",
        "sources": [],
        "level": level,
        "llm_mode": "local_knowledge",
    }
