"""Free-tier LLM integration (Gemini, Groq, OpenRouter) + Whisper STT."""

from __future__ import annotations

import json
import re
from typing import Any

import httpx

from knowledge_base import generate_offline_response


def _extract_json_block(raw_text: str) -> dict[str, Any] | None:
    """Parse JSON from a model reply, stripping optional markdown fences."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        brace_match = re.search(r"(\{.*\})", cleaned, flags=re.DOTALL)
        if brace_match:
            cleaned = brace_match.group(1)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def build_prompt(
    question: str,
    answer_mode: str,
    category: str,
    preferred_language: str,
    response_length: str,
    resume_context: str,
    session_history: list[dict[str, str]],
) -> str:
    """Build a structured interview prompt returning JSON for reliable UI rendering."""
    history_block = ""
    if session_history:
        recent = session_history[-4:]
        formatted = "\n".join(
            f"- Q: {item.get('question', '')[:180]} | Summary: {item.get('summary', '')[:160]}"
            for item in recent
        )
        history_block = f"\nRecent session context:\n{formatted}\n"

    resume_block = (
        f"\nCandidate Resume & Project Context:\n{resume_context.strip()[:1500]}\n"
        if resume_context.strip()
        else ""
    )

    mode_instructions = {
        "quick": "Provide a crisp, direct, high-signal 2-4 sentence interview answer.",
        "detailed": "Provide a short definition, deep technical explanation, practical code/system example, key interview points, and follow-up questions.",
        "coding": (
            f"Solve this coding problem in {preferred_language}. Explain brute-force and optimized approaches, "
            "provide clean runnable code, a step-by-step dry run on sample input, time & space complexity, edge cases, and test cases."
        ),
        "project": (
            "Answer grounded in the candidate's actual resume/project experience using STAR-style technical depth "
            "(architecture, trade-offs, measurable impact). If no resume is provided, give a strong project-template answer."
        ),
    }.get(answer_mode, "Provide a clear, structured technical interview explanation.")

    return (
        "You are Interview Copilot AI, an expert technical interview preparation coach for CS students and software engineers.\n"
        f"Category: {category}\n"
        f"Answer Mode: {answer_mode}\n"
        f"Response Length Preference: {response_length}\n"
        f"Preferred Programming Language: {preferred_language}\n"
        f"Instruction: {mode_instructions}\n"
        f"{history_block}"
        f"{resume_block}\n"
        f"User Question / Extracted Prompt:\n{question}\n\n"
        "Respond strictly as valid JSON with these exact keys:\n"
        "{\n"
        '  "short_definition": "string",\n'
        '  "detailed_explanation": "string",\n'
        '  "practical_example": "string (code or concrete example)",\n'
        '  "key_points": ["string", "string", "string"],\n'
        '  "follow_ups": ["string", "string", "string"],\n'
        '  "coding_solution": null OR {\n'
        '    "language": "string",\n'
        '    "brute_force": "string",\n'
        '    "optimized_approach": "string",\n'
        '    "code": "string",\n'
        '    "dry_run": "string",\n'
        '    "time_complexity": "string",\n'
        '    "space_complexity": "string",\n'
        '    "edge_cases": ["string"],\n'
        '    "test_cases": [{"input": "string", "expected": "string"}]\n'
        "  }\n"
        "}"
    )


async def _call_gemini(prompt: str, api_key: str, model: str) -> str:
    target_model = model or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.35,
            "responseMimeType": "application/json",
        },
    }
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(url, params={"key": api_key}, json=payload)
        resp.raise_for_status()
        data = resp.json()
    return data["candidates"][0]["content"]["parts"][0]["text"]


async def _call_openai_compatible(
    base_url: str,
    prompt: str,
    api_key: str,
    model: str,
    extra_headers: dict[str, str] | None = None,
) -> str:
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "Always respond with valid JSON matching the requested schema."},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.35,
    }
    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(base_url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    return data["choices"][0]["message"]["content"]


async def generate_ai_answer(
    question: str,
    answer_mode: str,
    category: str,
    provider: str = "gemini",
    api_key: str = "",
    model: str = "",
    preferred_language: str = "Python",
    response_length: str = "balanced",
    resume_context: str = "",
    session_history: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """Generate a structured interview answer using free cloud APIs or offline fallback."""
    if not api_key.strip() or provider == "offline":
        return generate_offline_response(
            question=question,
            answer_mode=answer_mode,
            category=category,
            preferred_language=preferred_language,
            resume_context=resume_context,
        )

    prompt = build_prompt(
        question=question,
        answer_mode=answer_mode,
        category=category,
        preferred_language=preferred_language,
        response_length=response_length,
        resume_context=resume_context,
        session_history=session_history or [],
    )

    try:
        if provider == "gemini":
            chosen_model = model or "gemini-2.5-flash"
            raw_reply = await _call_gemini(prompt, api_key.strip(), chosen_model)
        elif provider == "groq":
            chosen_model = model or "llama-3.3-70b-versatile"
            raw_reply = await _call_openai_compatible(
                "https://api.groq.com/openai/v1/chat/completions",
                prompt,
                api_key.strip(),
                chosen_model,
            )
        elif provider == "openrouter":
            chosen_model = model or "meta-llama/llama-3.3-70b-instruct:free"
            raw_reply = await _call_openai_compatible(
                "https://openrouter.ai/api/v1/chat/completions",
                prompt,
                api_key.strip(),
                chosen_model,
                extra_headers={
                    "HTTP-Referer": "https://sanskritiraj02.github.io/interview-copilot-ai",
                    "X-Title": "Interview Copilot AI",
                },
            )
        else:
            return generate_offline_response(
                question=question,
                answer_mode=answer_mode,
                category=category,
                preferred_language=preferred_language,
                resume_context=resume_context,
            )

        parsed = _extract_json_block(raw_reply)
        if parsed:
            parsed.setdefault("short_definition", raw_reply[:240])
            parsed.setdefault("detailed_explanation", raw_reply)
            parsed.setdefault("practical_example", "")
            parsed.setdefault("key_points", [])
            parsed.setdefault("follow_ups", [])
            parsed.setdefault("coding_solution", None)
            parsed["provider"] = provider
            parsed["model"] = chosen_model
            parsed["answer_mode"] = answer_mode
            parsed["category"] = category
            return parsed

        return {
            "provider": provider,
            "model": chosen_model,
            "answer_mode": answer_mode,
            "category": category,
            "short_definition": raw_reply[:280],
            "detailed_explanation": raw_reply,
            "practical_example": "",
            "key_points": [],
            "follow_ups": [],
            "coding_solution": None,
        }
    except Exception as exc:
        fallback = generate_offline_response(
            question=question,
            answer_mode=answer_mode,
            category=category,
            preferred_language=preferred_language,
            resume_context=resume_context,
        )
        fallback["notice"] = (
            f"Cloud provider ({provider}) returned an error ({type(exc).__name__}). "
            "Showing offline structured response instead."
        )
        return fallback


async def transcribe_with_groq_whisper(audio_bytes: bytes, filename: str, api_key: str) -> dict[str, Any]:
    """Transcribe uploaded microphone audio via Groq's free Whisper endpoint."""
    if not api_key.strip():
        return {
            "text": "",
            "error": "Groq API key is required for Whisper transcription; browser Web Speech API can be used without a key.",
        }

    files = {"file": (filename or "speech.webm", audio_bytes, "audio/webm")}
    data = {"model": "whisper-large-v3-turbo", "language": "en"}
    headers = {"Authorization": f"Bearer {api_key.strip()}"}

    async with httpx.AsyncClient(timeout=45.0) as client:
        resp = await client.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers=headers,
            files=files,
            data=data,
        )
        resp.raise_for_status()
        payload = resp.json()
    return {"text": payload.get("text", ""), "provider": "groq-whisper"}
