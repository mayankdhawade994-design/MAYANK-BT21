import json
from pathlib import Path
from typing import Any, Dict, List, Optional
import faiss
import httpx
import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer
from app.config import settings

LOCAL_DIM = 512
OPENAI_DIM = 1536

_local_vectorizer = HashingVectorizer(
    n_features=LOCAL_DIM,
    ngram_range=(1, 2),
    alternate_sign=False,
    norm="l2",
)


def _embed_local(texts: List[str]) -> np.ndarray:
    matrix = _local_vectorizer.transform(texts).toarray().astype("float32")
    faiss.normalize_L2(matrix)
    return matrix


def _embed_openai(texts: List[str]) -> Optional[np.ndarray]:
    if not settings.OPENAI_API_KEY:
        return None
    try:
        resp = httpx.post(
            "https://api.openai.com/v1/embeddings",
            headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
            json={"model": settings.OPENAI_EMBEDDING_MODEL, "input": texts},
            timeout=30.0,
        )
        resp.raise_for_status()
        data = resp.json()["data"]
        vectors = np.array([item["embedding"] for item in data], dtype="float32")
        faiss.normalize_L2(vectors)
        return vectors
    except Exception:
        return None


def compute_embeddings(texts: List[str]) -> tuple[np.ndarray, str]:
    if settings.LLM_PROVIDER.lower() == "openai" and settings.OPENAI_API_KEY:
        vecs = _embed_openai(texts)
        if vecs is not None:
            return vecs, "openai"
    return _embed_local(texts), "local"


class UserVectorStore:
    """Per-user isolated FAISS vector store."""

    def __init__(self, user_id: int):
        self.user_id = user_id
        self.user_dir: Path = settings.vector_path / f"user_{user_id}"
        self.user_dir.mkdir(parents=True, exist_ok=True)
        self.meta_file = self.user_dir / "metadata.json"

    def _index_file(self, backend: str) -> Path:
        return self.user_dir / f"faiss_{backend}.index"

    def _load_metadata(self) -> List[Dict[str, Any]]:
        if not self.meta_file.exists():
            return []
        try:
            return json.loads(self.meta_file.read_text(encoding="utf-8"))
        except Exception:
            return []

    def _save_metadata(self, items: List[Dict[str, Any]]) -> None:
        self.meta_file.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")

    def add_chunks(
        self,
        document_id: int,
        document_name: str,
        chunks: List[Dict[str, Any]],
    ) -> int:
        if not chunks:
            return 0
        texts = [c["content"] for c in chunks]
        vectors, backend = compute_embeddings(texts)
        dim = vectors.shape[1]

        index_path = self._index_file(backend)
        if index_path.exists():
            index = faiss.read_index(str(index_path))
            if index.d != dim:
                index = faiss.IndexFlatIP(dim)
        else:
            index = faiss.IndexFlatIP(dim)

        metadata = self._load_metadata()
        # Keep metadata aligned with index entries for this backend
        index.add(vectors)
        faiss.write_index(index, str(index_path))

        for c in chunks:
            metadata.append(
                {
                    "document_id": document_id,
                    "document_name": document_name,
                    "page_number": c["page_number"],
                    "chunk_index": c["chunk_index"],
                    "content": c["content"],
                    "backend": backend,
                }
            )
        self._save_metadata(metadata)
        return len(chunks)

    def search(
        self,
        query: str,
        top_k: int = 5,
        document_id: Optional[int] = None,
        min_score: float = 0.12,
    ) -> List[Dict[str, Any]]:
        metadata = self._load_metadata()
        if not metadata:
            return []

        # Determine which backend index exists
        backend = "openai" if (
            settings.LLM_PROVIDER.lower() == "openai"
            and settings.OPENAI_API_KEY
            and self._index_file("openai").exists()
        ) else "local"

        index_path = self._index_file(backend)
        if not index_path.exists():
            return []

        index = faiss.read_index(str(index_path))
        if index.ntotal == 0:
            return []

        if backend == "openai":
            q_vec = _embed_openai([query])
            if q_vec is None:
                return []
        else:
            q_vec = _embed_local([query])

        search_k = min(index.ntotal, max(top_k * 4, 20))
        scores, indices = index.search(q_vec, search_k)

        query_tokens = {t.lower() for t in query.split() if len(t) > 2}
        results: List[Dict[str, Any]] = []

        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(metadata):
                continue
            item = metadata[idx]
            if document_id is not None and item["document_id"] != document_id:
                continue

            # Slight lexical overlap boost for technical terms
            content_lower = item["content"].lower()
            overlap_hits = sum(1 for tok in query_tokens if tok in content_lower)
            combined_score = float(score) + min(0.15, overlap_hits * 0.03)

            if combined_score < min_score:
                continue

            results.append(
                {
                    "document_id": item["document_id"],
                    "document_name": item["document_name"],
                    "page_number": item["page_number"],
                    "chunk_index": item["chunk_index"],
                    "content": item["content"],
                    "score": round(min(combined_score, 0.99), 3),
                }
            )
            if len(results) >= top_k:
                break

        results.sort(key=lambda r: r["score"], reverse=True)
        return results
