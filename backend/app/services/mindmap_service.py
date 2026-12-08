from typing import Any, Dict, List, Optional
from app.services.llm_client import call_llm, extract_json_object, get_active_llm_provider
from app.services.vector_store import UserVectorStore

BRANCH_COLORS = ["#4f46e5", "#7c3aed", "#0284c7", "#059669", "#d97706", "#db2777"]

CURATED_MINDMAPS: Dict[str, Dict[str, Any]] = {
    "machine learning": {
        "title": "Machine Learning",
        "branches": [
            {
                "label": "Supervised Learning",
                "description": "Learns from labeled input-output pairs to predict outcomes.",
                "children": [
                    ("Classification", "Predicts discrete categories like spam vs non-spam."),
                    ("Regression", "Predicts continuous numerical values like house prices."),
                ],
            },
            {
                "label": "Unsupervised Learning",
                "description": "Finds hidden patterns and structure in unlabeled data.",
                "children": [
                    ("Clustering", "Groups similar data points together (e.g., K-Means)."),
                    ("Association", "Discovers co-occurring rules in datasets."),
                ],
            },
            {
                "label": "Reinforcement Learning",
                "description": "Learns optimal actions through trial, error, and rewards.",
                "children": [
                    ("Agent", "The decision-maker interacting with the world."),
                    ("Reward", "Feedback signal guiding better future actions."),
                    ("Environment", "The system or state space the agent operates in."),
                ],
            },
            {
                "label": "Applications",
                "description": "Real-world industries transformed by Machine Learning.",
                "children": [
                    ("Healthcare", "Disease diagnosis, medical imaging, and drug discovery."),
                    ("Banking", "Fraud detection, credit scoring, and risk modeling."),
                    ("Recommendation Systems", "Personalized courses, movies, and products."),
                ],
            },
        ],
    },
    "rag": {
        "title": "Retrieval-Augmented Generation (RAG)",
        "branches": [
            {
                "label": "Document Ingestion",
                "description": "Preparing study notes and files for semantic search.",
                "children": [
                    ("PDF / DOCX Parsing", "Extracting clean text and page numbers."),
                    ("Chunking", "Splitting long text into overlapping segments."),
                ],
            },
            {
                "label": "Vector Indexing",
                "description": "Turning text chunks into searchable meaning vectors.",
                "children": [
                    ("Embeddings", "Converting chunks into dense numeric vectors."),
                    ("Vector Database", "Storing vectors in FAISS or ChromaDB."),
                ],
            },
            {
                "label": "Semantic Retrieval",
                "description": "Finding the most relevant note passages for a query.",
                "children": [
                    ("Cosine Similarity", "Measuring closeness between query and chunk vectors."),
                    ("Top-K Context", "Selecting the highest-scoring passages."),
                ],
            },
            {
                "label": "Grounded Generation",
                "description": "Synthesizing accurate, cited answers for students.",
                "children": [
                    ("Prompt Injection", "Combining user question with retrieved context."),
                    ("Source Citations", "Displaying exact document names and page numbers."),
                ],
            },
        ],
    },
}


def _build_node_tree(title: str, branches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    nodes: List[Dict[str, Any]] = []
    root_children_ids: List[str] = []

    for b_idx, branch in enumerate(branches):
        branch_id = f"branch-{b_idx + 1}"
        color = BRANCH_COLORS[b_idx % len(BRANCH_COLORS)]
        root_children_ids.append(branch_id)
        child_ids: List[str] = []

        for c_idx, child in enumerate(branch.get("children", [])):
            if isinstance(child, (list, tuple)):
                c_label, c_desc = child[0], child[1]
            elif isinstance(child, dict):
                c_label = child.get("label", "Concept")
                c_desc = child.get("description", "")
            else:
                c_label, c_desc = str(child), f"Subtopic of {branch['label']}"

            child_id = f"{branch_id}-child-{c_idx + 1}"
            child_ids.append(child_id)
            nodes.append(
                {
                    "id": child_id,
                    "label": c_label,
                    "description": c_desc,
                    "color": color,
                    "depth": 2,
                    "parent_id": branch_id,
                    "children_ids": [],
                }
            )

        nodes.append(
            {
                "id": branch_id,
                "label": branch["label"],
                "description": branch.get("description", ""),
                "color": color,
                "depth": 1,
                "parent_id": "root",
                "children_ids": child_ids,
            }
        )

    root_node = {
        "id": "root",
        "label": title,
        "description": f"Central concept map for {title}. Click any branch to explore or collapse.",
        "color": "#312e81",
        "depth": 0,
        "parent_id": None,
        "children_ids": root_children_ids,
    }
    return [root_node] + nodes


def generate_mindmap(
    user_id: int,
    topic: Optional[str] = None,
    document_id: Optional[int] = None,
    source_text: Optional[str] = None,
) -> Dict[str, Any]:
    vector_store = UserVectorStore(user_id)
    hits: List[Dict[str, Any]] = []
    search_query = topic or (source_text[:120] if source_text else "main concepts overview")

    if document_id is not None or (not source_text and topic):
        hits = vector_store.search(query=search_query, top_k=5, document_id=document_id, min_score=0.05)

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

    source_type = "document" if hits and document_id is not None else ("text" if source_text else "topic")
    title = (topic or (hits[0]["document_name"] if hits else "Study Concept")).strip()

    if get_active_llm_provider() != "local":
        context = "\n".join(h["content"] for h in hits) if hits else (source_text or "")
        system_prompt = (
            "You are SmartLearn AI's Mind Map Generator. "
            "Respond ONLY with valid JSON: "
            '{"title": "...", "branches": [{"label": "...", "description": "...", "children": [{"label": "...", "description": "..."}]}]}. '
            "Create 4 main branches and 2-3 concise child nodes per branch."
        )
        user_prompt = f"Topic: {title}\nContext:\n{context[:3000]}"
        raw = call_llm(system_prompt, user_prompt, temperature=0.3)
        parsed = extract_json_object(raw)
        if parsed and isinstance(parsed.get("branches"), list) and parsed["branches"]:
            return {
                "title": parsed.get("title", title),
                "source_type": source_type,
                "nodes": _build_node_tree(parsed.get("title", title), parsed["branches"]),
                "sources": sources,
            }

    # Curated match
    if title.lower() in CURATED_MINDMAPS and not source_text and not hits:
        preset = CURATED_MINDMAPS[title.lower()]
        return {
            "title": preset["title"],
            "source_type": source_type,
            "nodes": _build_node_tree(preset["title"], preset["branches"]),
            "sources": sources,
        }

    # Dynamic deterministic mind map from retrieved document chunks or source_text
    combined_text = "\n".join(h["content"] for h in hits) if hits else (source_text or "")
    if combined_text.strip():
        sentences = [s.strip() for s in combined_text.replace("\n", ". ").split(".") if len(s.strip()) > 25]
        branches = []
        labels = ["Core Concepts", "Key Mechanisms", "Practical Examples", "Exam Takeaways"]
        for i in range(4):
            slice_sentences = sentences[i * 2 : (i + 1) * 2]
            if not slice_sentences and sentences:
                slice_sentences = [sentences[i % len(sentences)]]
            children = [
                (
                    " ".join(s.split()[:5]) + "...",
                    s,
                )
                for s in slice_sentences
            ]
            branches.append(
                {
                    "label": labels[i],
                    "description": f"{labels[i]} extracted from {title}.",
                    "children": children or [("Overview", f"Key idea from {title}")],
                }
            )
        return {
            "title": title,
            "source_type": source_type,
            "nodes": _build_node_tree(title, branches),
            "sources": sources,
        }

    # Generic topic fallback
    branches = [
        {
            "label": "Core Fundamentals",
            "description": f"Foundational principles and definitions of {title}.",
            "children": [
                ("Definition", f"What {title} is and why it matters."),
                ("Key Terminology", f"Essential terms associated with {title}."),
            ],
        },
        {
            "label": "How It Works",
            "description": f"Step-by-step workflow and architecture of {title}.",
            "children": [
                ("Input & Processing", "How data or instructions enter the system."),
                ("Output & Evaluation", "How results are produced and verified."),
            ],
        },
        {
            "label": "Advantages & Trade-offs",
            "description": f"Strengths and limitations of {title}.",
            "children": [
                ("Benefits", "Efficiency, scalability, and accuracy gains."),
                ("Challenges", "Complexity, resource needs, or edge cases."),
            ],
        },
        {
            "label": "Real-World Applications",
            "description": f"Where {title} is applied in industry and projects.",
            "children": [
                ("Industry Use Cases", f"Practical systems powered by {title}."),
                ("Exam Focus", "High-yield points for interviews and exams."),
            ],
        },
    ]
    return {
        "title": title,
        "source_type": source_type,
        "nodes": _build_node_tree(title, branches),
        "sources": sources,
    }
