# SmartLearn AI – RAG-Based Intelligent Learning & Knowledge Assistant

Full-stack AI learning application built with **React + Tailwind CSS + React Flow** and **FastAPI + MySQL + FAISS RAG**.

## Project Structure

- `backend/` — FastAPI REST API, SQLAlchemy models (MySQL), PyMuPDF/python-docx document chunking, per-user FAISS vector store, and RAG / Dictionary / Mind Map / Smart Points / Quiz services.
- `frontend/` — React.js + Vite + Tailwind CSS + `@xyflow/react` interactive UI.

## Setup & Running Locally

### 1. Database (MySQL)

1. Start your MySQL server and run `backend/init_db.sql` to create the `smartlearn_ai` database:
   ```sql
   mysql -u root -p < backend/init_db.sql
   ```
2. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` with your MySQL credentials:
   ```env
   DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@127.0.0.1:3306/smartlearn_ai
   ```
3. (Optional) Add your LLM API key (`OPENAI_API_KEY`, `GEMINI_API_KEY`, or `GROQ_API_KEY`) in `backend/.env`. Without an external key, SmartLearn AI still performs full FAISS semantic retrieval and grounded extractive tutoring.

### 2. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```

### 3. Frontend (React + Vite)

```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.
