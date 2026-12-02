#!/usr/bin/env python3
"""JSON bridge between the HireMeNow Node server and the local ATS engine."""

import json
import math
import sys
from pathlib import Path

import pdfplumber

from ats_scorer import score_resume_text

MAX_RESUME_CHARS = 100_000
MAX_JD_CHARS = 30_000
MAX_PDF_PAGES = 20


def extract_pdf(path: str) -> str:
    """Extract text while preserving word boundaries in common resume fonts."""
    with pdfplumber.open(path) as pdf:
        pages = pdf.pages[:MAX_PDF_PAGES]
        try:
            return "\n".join(
                page.extract_text(x_tolerance=1.5) or "" for page in pages
            )
        except Exception:
            return "\n".join(page.extract_text() or "" for page in pages)


def extract_resume(path: str) -> str:
    suffix = Path(path).suffix.lower()
    if suffix == ".pdf":
        return extract_pdf(path)
    if suffix in {".txt", ".md"}:
        return Path(path).read_text(encoding="utf-8", errors="replace")
    raise ValueError("Unsupported resume format. Upload a PDF or TXT file.")


def json_safe(value):
    """Convert numpy values and non-finite floats into strict JSON values."""
    if isinstance(value, dict):
        return {str(key): json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(item) for item in value]
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if hasattr(value, "item"):
        try:
            return json_safe(value.item())
        except (TypeError, ValueError):
            pass
    return value


def main() -> None:
    payload = json.load(sys.stdin)
    action = payload.get("action", "score")

    if payload.get("resume_file"):
        resume_text = extract_resume(payload["resume_file"])
    else:
        resume_text = str(payload.get("resume_text", ""))

    resume_text = resume_text.strip()
    if not resume_text:
        raise ValueError("No readable text found in the resume.")
    if len(resume_text) > MAX_RESUME_CHARS:
        raise ValueError("Resume text is too long. Keep it under 100,000 characters.")

    if action == "extract":
        result = {"resume_text": resume_text}
    elif action == "score":
        job_description = str(payload.get("job_description", "")).strip()
        if len(job_description) < 20:
            raise ValueError("Paste a job description of at least 20 characters.")
        if len(job_description) > MAX_JD_CHARS:
            raise ValueError("Job description is too long. Keep it under 30,000 characters.")

        result = {
            "resume_text": resume_text,
            "analysis": score_resume_text(resume_text, job_description),
        }
    else:
        raise ValueError("Unknown resume engine action.")

    json.dump({"success": True, "data": json_safe(result)}, sys.stdout)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        json.dump({"success": False, "error": str(exc)}, sys.stdout)
        sys.exit(1)