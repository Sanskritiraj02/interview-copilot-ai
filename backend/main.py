"""FastAPI server for Interview Copilot AI (Desktop & Local Web Backend)."""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from classifier import classify_question, parse_ocr_content
from database import (
    clear_all_history,
    create_session,
    delete_history_entry,
    delete_session,
    get_settings,
    init_db,
    list_history,
    list_sessions,
    save_history_entry,
    update_settings,
)
from llm_service import generate_ai_answer, transcribe_with_groq_whisper


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Interview Copilot AI Backend",
    version="1.0.0",
    description="Local FastAPI + SQLite + WebSocket backend for Interview Copilot AI.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ClassifyRequest(BaseModel):
    text: str


class OcrParseRequest(BaseModel):
    raw_text: str


class GenerateRequest(BaseModel):
    question: str = Field(..., min_length=1)
    answer_mode: str = Field(default="detailed")
    category: str | None = None
    input_method: str = Field(default="typed")
    session_id: str | None = None
    save_history: bool = True
    provider: str = Field(default="gemini")
    api_key: str = Field(default="")
    model: str = Field(default="")
    preferred_language: str = Field(default="Python")
    response_length: str = Field(default="balanced")
    resume_context: str = Field(default="")
    session_history: list[dict[str, str]] = Field(default_factory=list)


class SessionCreateRequest(BaseModel):
    title: str = Field(..., min_length=1)
    mode: str = Field(default="practice")
    topic: str = Field(default="General")


class ExecuteCodeRequest(BaseModel):
    language: str = Field(default="Python")
    code: str = Field(..., min_length=1)
    stdin: str = Field(default="")


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    """Return backend liveness and capability flags."""
    return {
        "status": "ok",
        "service": "interview-copilot-backend",
        "python_version": sys.version.split()[0],
        "database": "sqlite",
    }


@app.post("/api/classify")
async def classify_endpoint(payload: ClassifyRequest) -> dict[str, Any]:
    """Clean spoken/typed input and classify topic + recommended answer mode."""
    return classify_question(payload.text)


@app.post("/api/parse-ocr")
async def parse_ocr_endpoint(payload: OcrParseRequest) -> dict[str, Any]:
    """Extract constraints, language hints, and sample I/O from OCR text."""
    return parse_ocr_content(payload.raw_text)


@app.post("/api/generate")
async def generate_endpoint(payload: GenerateRequest) -> dict[str, Any]:
    """Classify question, generate AI response, and optionally save to SQLite history."""
    classification = classify_question(payload.question)
    resolved_category = payload.category or classification["category"]
    cleaned_question = classification["cleaned_question"] or payload.question.strip()

    response_data = await generate_ai_answer(
        question=cleaned_question,
        answer_mode=payload.answer_mode,
        category=resolved_category,
        provider=payload.provider,
        api_key=payload.api_key,
        model=payload.model,
        preferred_language=payload.preferred_language,
        response_length=payload.response_length,
        resume_context=payload.resume_context,
        session_history=payload.session_history,
    )

    saved_entry = None
    if payload.save_history:
        saved_entry = save_history_entry(
            question=cleaned_question,
            answer_mode=payload.answer_mode,
            category=resolved_category,
            response_data=response_data,
            input_method=payload.input_method,
            session_id=payload.session_id,
        )

    return {
        "classification": classification,
        "response": response_data,
        "history_entry": saved_entry,
    }


@app.post("/api/transcribe")
async def transcribe_endpoint(
    audio: UploadFile = File(...),
    api_key: str = Form(default=""),
) -> dict[str, Any]:
    """Transcribe audio upload using Groq Whisper free tier when key is provided."""
    content = await audio.read()
    return await transcribe_with_groq_whisper(content, audio.filename or "speech.webm", api_key)


@app.post("/api/execute")
async def execute_code_endpoint(payload: ExecuteCodeRequest) -> dict[str, Any]:
    """Run Python snippets locally with a strict timeout for practice verification."""
    lang = payload.language.lower()
    if lang != "python":
        return {
            "supported": False,
            "stdout": "",
            "stderr": f"Local backend runner supports Python directly; JavaScript runs in-browser. ({payload.language} requires a local compiler.)",
            "exit_code": -1,
        }

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tmp:
        tmp.write(payload.code)
        tmp_path = Path(tmp.name)

    try:
        proc = subprocess.run(
            [sys.executable, str(tmp_path)],
            input=payload.stdin,
            text=True,
            capture_output=True,
            timeout=5,
        )
        return {
            "supported": True,
            "stdout": proc.stdout[:8000],
            "stderr": proc.stderr[:4000],
            "exit_code": proc.returncode,
        }
    except subprocess.TimeoutExpired:
        return {
            "supported": True,
            "stdout": "",
            "stderr": "Execution timed out after 5 seconds.",
            "exit_code": 124,
        }
    finally:
        tmp_path.unlink(missing_ok=True)


@app.get("/api/sessions")
async def get_sessions_endpoint() -> list[dict[str, Any]]:
    return list_sessions()


@app.post("/api/sessions")
async def create_session_endpoint(payload: SessionCreateRequest) -> dict[str, Any]:
    return create_session(title=payload.title, mode=payload.mode, topic=payload.topic)


@app.delete("/api/sessions/{session_id}")
async def delete_session_endpoint(session_id: str) -> dict[str, bool]:
    deleted = delete_session(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True}


@app.get("/api/history")
async def get_history_endpoint(
    session_id: str | None = None,
    category: str | None = None,
    limit: int = 100,
) -> list[dict[str, Any]]:
    return list_history(session_id=session_id, category=category, limit=limit)


@app.delete("/api/history/{entry_id}")
async def delete_history_endpoint(entry_id: str) -> dict[str, bool]:
    deleted = delete_history_entry(entry_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History entry not found")
    return {"deleted": True}


@app.delete("/api/history")
async def clear_history_endpoint() -> dict[str, int]:
    removed = clear_all_history()
    return {"removed": removed}


@app.get("/api/settings")
async def get_settings_endpoint() -> dict[str, Any]:
    return get_settings()


@app.put("/api/settings")
async def update_settings_endpoint(payload: dict[str, Any]) -> dict[str, Any]:
    return update_settings(payload)


@app.websocket("/ws/practice")
async def practice_websocket(websocket: WebSocket) -> None:
    """Real-time WebSocket pipeline for question classification and answer streaming."""
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            question = str(data.get("question", "")).strip()
            if not question:
                await websocket.send_json({"stage": "error", "message": "Question cannot be empty."})
                continue

            await websocket.send_json({"stage": "classifying", "message": "Analyzing question & keywords..."})
            classification = classify_question(question)
            await websocket.send_json({"stage": "classified", "classification": classification})

            await websocket.send_json({"stage": "generating", "message": "Generating structured AI response..."})
            answer_mode = data.get("answer_mode") or classification["recommended_mode"]
            response_data = await generate_ai_answer(
                question=classification["cleaned_question"] or question,
                answer_mode=answer_mode,
                category=data.get("category") or classification["category"],
                provider=data.get("provider", "gemini"),
                api_key=data.get("api_key", ""),
                model=data.get("model", ""),
                preferred_language=data.get("preferred_language", "Python"),
                response_length=data.get("response_length", "balanced"),
                resume_context=data.get("resume_context", ""),
                session_history=data.get("session_history", []),
            )

            saved_entry = None
            if data.get("save_history", True):
                saved_entry = save_history_entry(
                    question=classification["cleaned_question"] or question,
                    answer_mode=answer_mode,
                    category=data.get("category") or classification["category"],
                    response_data=response_data,
                    input_method=data.get("input_method", "typed"),
                    session_id=data.get("session_id"),
                )

            await websocket.send_json(
                {
                    "stage": "complete",
                    "classification": classification,
                    "response": response_data,
                    "history_entry": saved_entry,
                }
            )
    except WebSocketDisconnect:
        return


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8765"))
    uvicorn.run("main:app", host="127.0.0.1", port=port, reload=False)
