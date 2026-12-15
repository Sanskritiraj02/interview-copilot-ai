"""Question processing, filler filtering, classification, and OCR parsing."""

from __future__ import annotations

import re
from typing import Any

FILLER_PATTERNS = [
    r"\b(um+|uh+|ah+|er+|like,|you know,|basically,|actually,|sort of|kind of)\b",
    r"\b(can you hear me|hello\??|test(?:ing)? 1 2 3)\b",
]

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "OOP": [
        "encapsulation", "inheritance", "polymorphism", "abstraction", "virtual",
        "override", "overload", "class", "object", "interface", "abstract class",
        "access modifier", "constructor", "destructor", "oop", "solid", "vtable",
    ],
    "Coding & DSA": [
        "array", "linked list", "tree", "binary tree", "bst", "graph", "dfs", "bfs",
        "dynamic programming", "dp", "recursion", "backtracking", "heap", "stack",
        "queue", "hash", "trie", "sort", "binary search", "sliding window", "two pointer",
        "time complexity", "space complexity", "leetcode", "return the", "given an array",
        "given a string", "constraints:", "input:", "output:", "example 1:",
    ],
    "DBMS & SQL": [
        "sql", "dbms", "acid", "normalization", "1nf", "2nf", "3nf", "bcnf", "join",
        "inner join", "left join", "index", "b-tree", "transaction", "deadlock", "lock",
        "primary key", "foreign key", "nosql", "mongodb", "sharding", "query",
    ],
    "OS & Networks": [
        "operating system", "process", "thread", "mutex", "semaphore", "deadlock",
        "paging", "virtual memory", "cpu scheduling", "tcp", "udp", "http", "https",
        "dns", "osi", "ip address", "subnet", "socket", "tls", "ssl", "cache",
    ],
    "Full-Stack & Web": [
        "react", "node", "express", "javascript", "typescript", "html", "css",
        "rest api", "graphql", "dom", "closure", "promise", "async", "await",
        "jwt", "cors", "middleware", "state management", "hooks", "vite",
    ],
    "Behavioral & HR": [
        "tell me about yourself", "strength", "weakness", "conflict", "challenge",
        "team", "leadership", "deadline", "mistake", "project you built", "why should we hire",
        "proud of", "disagreement", "pressure",
    ],
}


def clean_transcript(text: str) -> str:
    """Filter pauses, filler words, and conversational noise from spoken transcripts."""
    cleaned = re.sub(r"\s+", " ", text).strip()
    for pattern in FILLER_PATTERNS:
        cleaned = re.sub(pattern, "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+([?.!,])", r"\1", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    return cleaned


def extract_keywords(text: str) -> list[str]:
    """Identify technical keywords present in a question."""
    lowered = text.lower()
    found: list[str] = []
    for keywords in CATEGORY_KEYWORDS.values():
        for kw in keywords:
            if kw in lowered and kw not in found:
                found.append(kw)
    return found[:10]


def classify_question(text: str) -> dict[str, Any]:
    """Classify a question by topic category and recommended answer mode."""
    cleaned = clean_transcript(text)
    lowered = cleaned.lower()

    scores: dict[str, int] = {cat: 0 for cat in CATEGORY_KEYWORDS}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        for kw in keywords:
            if kw in lowered:
                scores[cat] += 2 if len(kw) > 4 else 1

    best_category = max(scores, key=lambda c: scores[c])
    if scores[best_category] == 0:
        best_category = "Technical General"

    is_coding = (
        best_category == "Coding & DSA"
        or any(marker in lowered for marker in ["write a function", "write a program", "implement", "complexity", "constraints", "example 1"])
    )
    is_project = any(marker in lowered for marker in ["your project", "your resume", "you built", "experience with"])

    recommended_mode = "coding" if is_coding else ("project" if is_project else "detailed")

    return {
        "cleaned_question": cleaned,
        "category": best_category,
        "recommended_mode": recommended_mode,
        "keywords": extract_keywords(cleaned),
        "confidence": min(0.98, 0.55 + 0.1 * scores.get(best_category, 0)),
    }


def parse_ocr_content(raw_text: str) -> dict[str, Any]:
    """Extract structured coding problem components from OCR output."""
    text = raw_text.replace("\r\n", "\n").strip()
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    title = lines[0][:120] if lines else "Extracted Screen Question"

    detected_languages: list[str] = []
    for lang in ["C++", "Python", "JavaScript", "TypeScript", "Java", "SQL", "C"]:
        pattern = r"\b" + re.escape(lang) + r"\b"
        if re.search(pattern, text, flags=re.IGNORECASE):
            detected_languages.append(lang)

    constraints: list[str] = []
    constraints_match = re.search(
        r"Constraints\s*:?\s*(.+?)(?=\n(?:Example|Input|Output|Follow-up|Note)|$)",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if constraints_match:
        constraints = [
            line.strip(" -•*\t")
            for line in constraints_match.group(1).split("\n")
            if line.strip()
        ][:6]

    examples: list[dict[str, str]] = []
    io_matches = re.findall(
        r"Input\s*:?\s*(.+?)\s*Output\s*:?\s*(.+?)(?=(?:\n\s*(?:Explanation|Input|Example|Constraints)|$))",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    for inp, out in io_matches[:4]:
        examples.append({"input": inp.strip(), "output": out.strip()})

    classification = classify_question(text)

    return {
        "title": title,
        "raw_text": text,
        "detected_languages": detected_languages,
        "constraints": constraints,
        "examples": examples,
        "classification": classification,
        "structured_prompt": (
            f"Problem: {title}\n\n{text}"
            if text
            else "No readable text detected in the selected screen region."
        ),
    }
