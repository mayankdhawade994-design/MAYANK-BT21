import asyncio
import os
import tempfile

# Configure isolated SQLite test database & temp storage before importing app
_tmp_dir = tempfile.mkdtemp(prefix="smartlearn_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir}/test.db"
os.environ["UPLOAD_DIR"] = f"{_tmp_dir}/uploads"
os.environ["VECTOR_DIR"] = f"{_tmp_dir}/vectors"
os.environ["LLM_PROVIDER"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["GEMINI_API_KEY"] = ""
os.environ["GROQ_API_KEY"] = ""

import httpx  # noqa: E402
from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


async def _run_full_flow():
    Base.metadata.create_all(bind=engine)
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Health
        res = await client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"

        # 2. Register Student A
        reg = await client.post(
            "/api/register",
            json={
                "full_name": "Aarav Sharma",
                "email": "aarav@smartlearn.ai",
                "password": "password123",
                "confirm_password": "password123",
            },
        )
        assert reg.status_code == 201, reg.text

        # 3. Login Student A
        login = await client.post(
            "/api/login",
            json={"email": "aarav@smartlearn.ai", "password": "password123"},
        )
        assert login.status_code == 200
        assert login.json()["message"] == "You have successfully logged in!"
        token_a = login.json()["access_token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # 4. Upload study notes (TXT)
        notes_content = (
            b"Retrieval-Augmented Generation (RAG) combines semantic vector search with LLMs. "
            b"Documents are split into chunks, converted into embeddings, and stored in FAISS. "
            b"Tokenization splits text into subword tokens before embeddings are computed."
        )
        upload = await client.post(
            "/api/upload",
            headers=headers_a,
            data={"subject": "LLMs & RAG"},
            files={"files": ("rag_notes.txt", notes_content, "text/plain")},
        )
        assert upload.status_code == 201, upload.text
        docs = upload.json()
        assert len(docs) == 1
        doc_id = docs[0]["id"]
        assert docs[0]["chunk_count"] >= 1

        # 5. List documents
        list_docs = await client.get("/api/documents", headers=headers_a)
        assert list_docs.status_code == 200
        assert len(list_docs.json()) == 1

        # 6. RAG Chat - Document-based answer
        chat_doc = await client.post(
            "/api/chat",
            headers=headers_a,
            json={
                "question": "How does Retrieval-Augmented Generation use FAISS embeddings?",
                "level": "intermediate",
                "document_id": doc_id,
            },
        )
        assert chat_doc.status_code == 200, chat_doc.text
        chat_data = chat_doc.json()
        assert chat_data["answer_mode"] == "document_based"
        assert len(chat_data["sources"]) >= 1
        assert chat_data["sources"][0]["document_name"] == "rag_notes.txt"

        # 7. RAG Chat - General knowledge mode
        chat_gen = await client.post(
            "/api/chat",
            headers=headers_a,
            json={
                "question": "Explain the difference between Python and Java.",
                "level": "beginner",
                "mode": "general",
            },
        )
        assert chat_gen.status_code == 200
        assert chat_gen.json()["answer_mode"] == "general_knowledge"
        assert chat_gen.json()["sources"] == []

        # 8. Privacy isolation: Register Student B and verify Student B cannot see Student A's doc
        await client.post(
            "/api/register",
            json={
                "full_name": "Priya Verma",
                "email": "priya@smartlearn.ai",
                "password": "password123",
                "confirm_password": "password123",
            },
        )
        login_b = await client.post(
            "/api/login",
            json={"email": "priya@smartlearn.ai", "password": "password123"},
        )
        headers_b = {"Authorization": f"Bearer {login_b.json()['access_token']}"}
        docs_b = await client.get("/api/documents", headers=headers_b)
        assert docs_b.status_code == 200
        assert docs_b.json() == []

        forbidden_chat = await client.post(
            "/api/chat",
            headers=headers_b,
            json={"question": "Test", "document_id": doc_id},
        )
        assert forbidden_chat.status_code == 404

        # 9. Smart Word Meaning + Vocabulary
        word_res = await client.post(
            "/api/explain-word",
            headers=headers_a,
            json={"word": "Tokenization", "action": "explain"},
        )
        assert word_res.status_code == 200
        assert "tokens" in word_res.json()["meaning"].lower()
        assert len(word_res.json()["hindi_explanation"]) > 5

        vocab_res = await client.post(
            "/api/vocabulary",
            headers=headers_a,
            json={
                "word": "Tokenization",
                "meaning": word_res.json()["meaning"],
                "simple_explanation": word_res.json()["simple_explanation"],
                "example": word_res.json()["example"],
                "related_terms": word_res.json()["related_terms"],
            },
        )
        assert vocab_res.status_code == 200

        # 10. Mind Map Generator
        mm_res = await client.post(
            "/api/generate-mindmap",
            headers=headers_a,
            json={"topic": "Machine Learning"},
        )
        assert mm_res.status_code == 200
        assert len(mm_res.json()["nodes"]) >= 5

        # 11. Smart Points Generator (Exam mode)
        sp_res = await client.post(
            "/api/generate-smart-points",
            headers=headers_a,
            json={"topic": "RAG", "document_id": doc_id, "format_type": "exam", "document_based": True},
        )
        assert sp_res.status_code == 200
        assert sp_res.json()["exam_answers"] is not None

        # 12. Quiz Generator & Submit
        quiz_res = await client.post(
            "/api/generate-quiz",
            headers=headers_a,
            json={"topic": "RAG", "document_id": doc_id, "difficulty": "medium", "question_count": 6},
        )
        assert quiz_res.status_code == 200
        assert len(quiz_res.json()["questions"]) == 6

        submit_res = await client.post(
            "/api/quiz/submit",
            headers=headers_a,
            json={"topic": "RAG", "difficulty": "medium", "total_questions": 6, "score": 5},
        )
        assert submit_res.status_code == 200
        assert submit_res.json()["percentage"] == 83.3

        # 13. Learning Catalog & Progress
        cat_res = await client.get("/api/learning/catalog")
        assert cat_res.status_code == 200
        assert len(cat_res.json()["programming_languages"]) == 9

        prog_res = await client.get("/api/progress", headers=headers_a)
        assert prog_res.status_code == 200
        assert prog_res.json()["summary"]["documents_uploaded"] == 1
        assert prog_res.json()["summary"]["quizzes_taken"] == 1


def test_full_rag_learning_flow():
    asyncio.run(_run_full_flow())
