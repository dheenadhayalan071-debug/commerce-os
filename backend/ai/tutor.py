from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from backend.models.domain import Lesson, Topic, Chapter, Subject
from backend.ai.gateway import call_llm_gateway


LANGUAGE_HEADERS = {
    "en": {
        "grounded": "Grounded CBSE Class XII Explanation",
        "formulas": "Key Formulas & Rules",
        "next_step": "Suggested Next Action",
        "hint_prefix": "Progressive Hint",
        "fallback": "I searched the approved CBSE Class XII Commerce 2026-27 repository. Here is a structured guide based on your question:",
    },
    "hi": {
        "grounded": "प्रमाणित CBSE कक्षा 12 व्याख्या",
        "formulas": "मुख्य सूत्र और नियम",
        "next_step": "अगला सुझावित कदम",
        "hint_prefix": "चरणबद्ध संकेत (Hint)",
        "fallback": "मैंने स्वीकृत CBSE कक्षा 12 कॉमर्स 2026-27 पाठ्यक्रम से जानकारी खोजी है। आपके प्रश्न के लिए मुख्य बिंदु:",
    },
    "ta": {
        "grounded": "அங்கீகரிக்கப்பட்ட CBSE வகுப்பு 12 விளக்கம்",
        "formulas": "முக்கிய சூத்திரங்கள் மற்றும் விதிகள்",
        "next_step": "அடுத்த பரிந்துரைக்கப்பட்ட செயல்",
        "hint_prefix": "படிப்படியான குறிப்பு (Hint)",
        "fallback": "அங்கீகரிக்கப்பட்ட CBSE வகுப்பு 12 வணிகவியல் 2026-27 பாடத்திட்டத்திலிருந்து பெறப்பட்ட விளக்கம்:",
    },
}


def generate_grounded_tutor_response(
    db: Session,
    query: str,
    subject_id: Optional[int] = None,
    chapter_id: Optional[int] = None,
    language: str = "en",
    mode: str = "explain",  # explain, hint, example
) -> Dict[str, Any]:
    lang = language if language in LANGUAGE_HEADERS else "en"
    hdr = LANGUAGE_HEADERS[lang]

    # Retrieve published lessons filtered by subject/chapter if given
    q = db.query(Lesson).join(Topic).join(Chapter).join(Subject).filter(Lesson.status == "published")
    if chapter_id:
        q = q.filter(Chapter.id == chapter_id)
    elif subject_id:
        q = q.filter(Subject.id == subject_id)

    candidates = q.all()
    query_terms = [w.lower() for w in query.split() if len(w) > 2]

    scored: List[tuple[int, Lesson]] = []
    for lesson in candidates:
        haystack = f"{lesson.title} {lesson.content_markdown} {' '.join(lesson.key_notes or [])}".lower()
        score = sum(2 if t in lesson.title.lower() else (1 if t in haystack else 0) for t in query_terms)
        scored.append((score, lesson))

    scored.sort(key=lambda x: x[0], reverse=True)
    top_lessons = [l for s, l in scored[:2] if s > 0] or ([scored[0][1]] if scored else [])

    sources = []
    parts = []

    if mode == "hint":
        parts.append(f"**{hdr['hint_prefix']}**")
        if top_lessons:
            lesson = top_lessons[0]
            notes = lesson.key_notes or []
            formulas = lesson.formulas or []
            parts.append(f"Focus on **{lesson.title}**.")
            if notes:
                parts.append(f"Step 1: Recall that *{notes[0]}*.")
            if formulas:
                f0 = formulas[0]
                parts.append(f"Step 2: Apply the formula **{f0.get('name', 'Key Formula')}**: `{f0.get('expression', '')}`.")
            parts.append("Try working out the next step yourself, then ask me to verify your workings!")
            sources.append({
                "lesson_id": lesson.id,
                "title": lesson.title,
                "provenance": lesson.source_provenance,
                "version": lesson.version,
            })
        else:
            parts.append("Break the question into: (1) Given values, (2) Applicable CBSE concept/formula, (3) Step-wise calculation.")
    else:
        parts.append(f"**{hdr['grounded']}**")
        if top_lessons:
            for lesson in top_lessons:
                sources.append({
                    "lesson_id": lesson.id,
                    "title": lesson.title,
                    "provenance": lesson.source_provenance,
                    "version": lesson.version,
                })
            primary = top_lessons[0]
            parts.append(f"### {primary.title}")
            # Include concise excerpt + key notes
            notes = primary.key_notes or []
            if notes:
                for n in notes[:4]:
                    parts.append(f"- {n}")
            else:
                parts.append(primary.content_markdown[:450] + "...")

            formulas = primary.formulas or []
            if formulas:
                parts.append(f"\n**{hdr['formulas']}:**")
                for f in formulas[:3]:
                    parts.append(f"- **{f.get('name')}**: `{f.get('expression')}`")

            parts.append(
                f"\n**{hdr['next_step']}:** Practice 2-3 chapter questions on *{primary.title}* or ask for a worked example."
            )
        else:
            parts.append(hdr["fallback"])
            parts.append(
                "- Identify the exact CBSE chapter and marking scheme weightage.\n"
                "- For Accountancy numericals, always show Working Notes (WN) clearly for step-wise marks.\n"
                "- For Business Studies case studies, quote lines from the case before naming the concept."
            )

    # Attempt live free-tier/open-source LLM (Groq / Gemini / OpenRouter) grounded in retrieved CBSE lessons
    context_text = "\n\n".join(
        f"Source: {l.title} ({l.source_provenance})\n{l.content_markdown[:800]}" for l in top_lessons
    )
    llm_answer = call_llm_gateway(
        system_prompt=(
            "You are ArthaClass AI, an expert CBSE Class XII Commerce teacher. "
            f"Mode: {mode}. Ground your answer in the official CBSE/NCERT context below:\n{context_text}"
        ),
        user_prompt=query,
        language=lang,
    )
    if llm_answer:
        return {
            "answer": llm_answer,
            "sources": sources,
            "language": lang,
            "mode": mode,
        }

    return {
        "answer": "\n".join(parts),
        "sources": sources,
        "language": lang,
        "mode": mode,
    }
