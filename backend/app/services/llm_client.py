import json
from typing import Any, Dict, Optional
import httpx
from app.config import settings


def get_active_llm_provider() -> str:
    provider = settings.LLM_PROVIDER.strip().lower()
    if provider == "openai" and settings.OPENAI_API_KEY:
        return "openai"
    if provider == "gemini" and settings.GEMINI_API_KEY:
        return "gemini"
    if provider == "groq" and settings.GROQ_API_KEY:
        return "groq"
    # Auto-detect if a key is provided without LLM_PROVIDER explicitly set
    if settings.OPENAI_API_KEY:
        return "openai"
    if settings.GEMINI_API_KEY:
        return "gemini"
    if settings.GROQ_API_KEY:
        return "groq"
    return "local"


def call_llm(system_prompt: str, user_prompt: str, temperature: float = 0.3) -> Optional[str]:
    provider = get_active_llm_provider()
    if provider == "local":
        return None

    try:
        if provider == "openai":
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                json={
                    "model": settings.OPENAI_MODEL,
                    "temperature": temperature,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
                timeout=45.0,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]

        if provider == "groq":
            resp = httpx.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
                json={
                    "model": settings.GROQ_MODEL,
                    "temperature": temperature,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
                timeout=45.0,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]

        if provider == "gemini":
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
            )
            resp = httpx.post(
                url,
                json={
                    "contents": [
                        {
                            "parts": [
                                {"text": f"{system_prompt}\n\n{user_prompt}"}
                            ]
                        }
                    ],
                    "generationConfig": {"temperature": temperature},
                },
                timeout=45.0,
            )
            resp.raise_for_status()
            candidates = resp.json().get("candidates", [])
            if candidates:
                return candidates[0]["content"]["parts"][0]["text"]
    except Exception:
        return None
    return None


def extract_json_object(raw_text: Optional[str]) -> Optional[Dict[str, Any]]:
    if not raw_text:
        return None
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    try:
        return json.loads(cleaned)
    except Exception:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(cleaned[start : end + 1])
            except Exception:
                return None
    return None
