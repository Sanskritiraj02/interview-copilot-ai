"""Tests for Interview Copilot AI FastAPI backend."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import database  # noqa: E402
from classifier import classify_question, clean_transcript, parse_ocr_content  # noqa: E402
from main import (  # noqa: E402
    ExecuteCodeRequest,
    GenerateRequest,
    delete_history_endpoint,
    execute_code_endpoint,
    generate_endpoint,
    get_history_endpoint,
    health_check,
)


def _run_coro(coro: Any) -> Any:
    """Step an async FastAPI handler directly without creating OS socket pairs."""
    try:
        while True:
            coro.send(None)
    except StopIteration as stop:
        return stop.value


@pytest.fixture()
def temp_db(tmp_path: Path) -> Path:
    test_db = tmp_path / "test_copilot.db"
    database.DB_PATH = test_db
    database.init_db(test_db)
    return test_db


def test_health(temp_db: Path) -> None:
    data = _run_coro(health_check())
    assert data["status"] == "ok"
    assert data["database"] == "sqlite"


def test_clean_and_classify() -> None:
    cleaned = clean_transcript("Um, basically what is runtime polymorphism in C++?")
    assert "um" not in cleaned.lower()
    result = classify_question(cleaned)
    assert result["category"] == "OOP"
    assert "polymorphism" in result["keywords"]


def test_ocr_parser() -> None:
    sample = (
        "Two Sum\n"
        "Given an array of integers nums and an integer target in Python.\n"
        "Constraints:\n"
        "- 2 <= nums.length <= 10^4\n"
        "Input: nums = [2,7,11,15], target = 9\n"
        "Output: [0,1]\n"
    )
    parsed = parse_ocr_content(sample)
    assert parsed["title"] == "Two Sum"
    assert "Python" in parsed["detected_languages"]
    assert len(parsed["constraints"]) == 1
    assert len(parsed["examples"]) == 1


def test_generate_and_history_crud(temp_db: Path) -> None:
    body = _run_coro(
        generate_endpoint(
            GenerateRequest(
                question="Explain Encapsulation with C++ example",
                answer_mode="detailed",
                provider="offline",
                session_id="sess-1",
                save_history=True,
            )
        )
    )
    assert body["response"]["category"] == "OOP"
    assert "Encapsulation" in body["response"]["short_definition"]

    items = _run_coro(get_history_endpoint())
    assert len(items) == 1
    entry_id = items[0]["id"]

    del_resp = _run_coro(delete_history_endpoint(entry_id))
    assert del_resp["deleted"] is True
    assert _run_coro(get_history_endpoint()) == []


def test_execute_python(temp_db: Path) -> None:
    data = _run_coro(
        execute_code_endpoint(
            ExecuteCodeRequest(language="Python", code="print(2 + 3)")
        )
    )
    assert data["exit_code"] == 0
    assert data["stdout"].strip() == "5"
