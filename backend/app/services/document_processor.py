from dataclasses import dataclass
from pathlib import Path
from typing import List
import fitz  # PyMuPDF
from docx import Document as DocxDocument


@dataclass
class ExtractedChunk:
    chunk_index: int
    page_number: int
    content: str


def _split_text(text: str, chunk_size: int = 750, overlap: int = 120) -> List[str]:
    cleaned = " ".join(text.split())
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    chunks: List[str] = []
    start = 0
    while start < len(cleaned):
        end = min(start + chunk_size, len(cleaned))
        if end < len(cleaned):
            # Try to break at sentence or word boundary
            last_period = cleaned.rfind(". ", start, end)
            last_space = cleaned.rfind(" ", start, end)
            if last_period > start + chunk_size // 2:
                end = last_period + 1
            elif last_space > start + chunk_size // 2:
                end = last_space

        piece = cleaned[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(cleaned):
            break
        start = max(end - overlap, start + 1)
    return chunks


def extract_document_chunks(file_path: Path, file_type: str) -> tuple[int, List[ExtractedChunk]]:
    """Extract text from PDF, DOCX, or TXT and split into page-aware chunks."""
    ext = file_type.lower().lstrip(".")
    chunks: List[ExtractedChunk] = []
    chunk_idx = 0
    page_count = 1

    if ext == "pdf":
        with fitz.open(str(file_path)) as doc:
            page_count = max(len(doc), 1)
            for page_num, page in enumerate(doc, start=1):
                page_text = page.get_text("text") or ""
                for piece in _split_text(page_text):
                    chunks.append(
                        ExtractedChunk(
                            chunk_index=chunk_idx,
                            page_number=page_num,
                            content=piece,
                        )
                    )
                    chunk_idx += 1

    elif ext == "docx":
        docx = DocxDocument(str(file_path))
        paragraphs = [p.text.strip() for p in docx.paragraphs if p.text and p.text.strip()]
        # Approximate pages (~1800 chars per page) so page references stay meaningful
        full_text = "\n".join(paragraphs)
        page_count = max(1, (len(full_text) // 1800) + 1)
        char_cursor = 0
        for piece in _split_text(full_text):
            approx_page = min(page_count, (char_cursor // 1800) + 1)
            chunks.append(
                ExtractedChunk(
                    chunk_index=chunk_idx,
                    page_number=approx_page,
                    content=piece,
                )
            )
            chunk_idx += 1
            char_cursor += len(piece)

    elif ext == "txt":
        text = file_path.read_text(encoding="utf-8", errors="ignore")
        page_count = max(1, (len(text) // 1800) + 1)
        char_cursor = 0
        for piece in _split_text(text):
            approx_page = min(page_count, (char_cursor // 1800) + 1)
            chunks.append(
                ExtractedChunk(
                    chunk_index=chunk_idx,
                    page_number=approx_page,
                    content=piece,
                )
            )
            chunk_idx += 1
            char_cursor += len(piece)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")

    return page_count, chunks
