from datetime import datetime, date, timedelta, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import (
    hash_password, verify_password, create_access_token, get_current_user, require_roles
)
from backend.models.domain import (
    User, StudentProfile, AcademicSession, Subject, StudentSubject,
    Chapter, Topic, Lesson, LessonProgress, Question, Examination,
    ExamAttempt, AnswerSubmission, StudyPlan, StudyTask, StudySession,
    RevisionItem, AIMessage, ContentReview
)
from backend.ai.evaluator import evaluate_answer
from backend.ai.tutor import generate_grounded_tutor_response
from backend.modules.mastery.service import get_mastery_overview, update_chapter_mastery
from backend.modules.planning.service import generate_deterministic_plan, recalculate_plan

router = APIRouter()


# --- Pydantic Schemas ---
class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    ui_language: str = "en"
    teaching_language: str = "en"
    exam_language: str = "en"
    target_score: int = 90
    exam_date: date = date(2027, 2, 20)
    daily_study_minutes: int = 180
    subject_ids: List[int] = []


class LessonProgressRequest(BaseModel):
    completed: Optional[bool] = None
    bookmarked: Optional[bool] = None
    time_spent_seconds: Optional[int] = None


class SaveAnswerRequest(BaseModel):
    question_id: int
    response_text: str


class CompleteTaskRequest(BaseModel):
    actual_minutes: int = 40


class StudySessionRequest(BaseModel):
    subject_id: Optional[int] = None
    task_id: Optional[int] = None
    duration_minutes: int


class TutorMessageRequest(BaseModel):
    message: str
    subject_id: Optional[int] = None
    chapter_id: Optional[int] = None
    language: str = "en"
    mode: str = "explain"  # explain, hint, example


class ContentPublishRequest(BaseModel):
    lesson_id: int
    to_status: str  # ai_checked, human_reviewed, approved, published, archived
    comments: Optional[str] = ""


# --- 1. Identity & Onboarding ---
@router.post("/auth/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=req.email,
        full_name=req.full_name,
        password_hash=hash_password(req.password),
        role="student",
    )
    db.add(user)
    db.flush()
    session_26 = db.query(AcademicSession).filter(AcademicSession.is_active == True).first()
    profile = StudentProfile(
        user_id=user.id,
        academic_session_id=session_26.id if session_26 else None,
        onboarding_completed=False,
    )
    db.add(profile)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email, user.role)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user, db)}


@router.post("/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user.id, user.email, user.role)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user, db)}


@router.get("/auth/me")
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(user, db)


@router.post("/auth/profile")
def update_profile(
    req: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not profile:
        session_26 = db.query(AcademicSession).filter(AcademicSession.is_active == True).first()
        profile = StudentProfile(user_id=user.id, academic_session_id=session_26.id if session_26 else None)
        db.add(profile)
        db.flush()

    profile.ui_language = req.ui_language
    profile.teaching_language = req.teaching_language
    profile.exam_language = req.exam_language
    profile.target_score = req.target_score
    profile.exam_date = req.exam_date
    profile.daily_study_minutes = req.daily_study_minutes
    profile.onboarding_completed = True

    if req.subject_ids:
        db.query(StudentSubject).filter(StudentSubject.student_id == profile.id).delete()
        for sid in req.subject_ids:
            db.add(StudentSubject(student_id=profile.id, subject_id=sid))

    db.commit()
    generate_deterministic_plan(db, user.id)
    return _serialize_user(user, db)


def _serialize_user(user: User, db: Session):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    selected_ids = []
    if profile:
        selected_ids = [
            ss.subject_id for ss in db.query(StudentSubject).filter(StudentSubject.student_id == profile.id).all()
        ]
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "profile": {
            "ui_language": profile.ui_language,
            "teaching_language": profile.teaching_language,
            "exam_language": profile.exam_language,
            "target_score": profile.target_score,
            "exam_date": profile.exam_date.isoformat(),
            "daily_study_minutes": profile.daily_study_minutes,
            "onboarding_completed": profile.onboarding_completed,
            "subject_ids": selected_ids,
        } if profile else None,
    }


# --- 2. Academic & Curriculum ---
@router.get("/subjects")
def list_subjects(db: Session = Depends(get_db)):
    subjects = db.query(Subject).all()
    return [
        {
            "id": s.id,
            "code": s.code,
            "name": s.name,
            "name_hi": s.name_hi,
            "name_ta": s.name_ta,
            "description": s.description,
            "is_core": s.is_core,
            "is_optional_math": s.is_optional_math,
            "total_marks": s.total_marks,
            "color": s.color,
            "chapter_count": len(s.chapters),
        }
        for s in subjects
    ]


@router.get("/subjects/{subject_id}/chapters")
def list_chapters(subject_id: int, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    result = []
    for ch in subject.chapters:
        lessons = []
        for t in ch.topics:
            for l in t.lessons:
                if l.status == "published":
                    lessons.append({
                        "id": l.id,
                        "title": l.title,
                        "estimated_minutes": l.estimated_minutes,
                        "version": l.version,
                        "source_provenance": l.source_provenance,
                    })
        result.append({
            "id": ch.id,
            "subject_id": ch.subject_id,
            "order_index": ch.order_index,
            "title": ch.title,
            "title_hi": ch.title_hi,
            "title_ta": ch.title_ta,
            "weightage_marks": ch.weightage_marks,
            "estimated_minutes": ch.estimated_minutes,
            "summary": ch.summary,
            "lessons": lessons,
        })
    return result


# --- 3. Content & Lesson Delivery ---
@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    prog = (
        db.query(LessonProgress)
        .filter(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson_id)
        .first()
    )
    topic = lesson.topic
    chapter = topic.chapter if topic else None
    return {
        "id": lesson.id,
        "title": lesson.title,
        "language": lesson.language,
        "version": lesson.version,
        "status": lesson.status,
        "source_provenance": lesson.source_provenance,
        "author_name": lesson.author_name,
        "reviewer_name": lesson.reviewer_name,
        "content_markdown": lesson.content_markdown,
        "key_notes": lesson.key_notes or [],
        "formulas": lesson.formulas or [],
        "estimated_minutes": lesson.estimated_minutes,
        "chapter_id": chapter.id if chapter else None,
        "subject_id": chapter.subject_id if chapter else None,
        "progress": {
            "completed": prog.completed if prog else False,
            "bookmarked": prog.bookmarked if prog else False,
            "time_spent_seconds": prog.time_spent_seconds if prog else 0,
        },
    }


@router.post("/lessons/{lesson_id}/progress")
def update_lesson_progress(
    lesson_id: int,
    req: LessonProgressRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    prog = (
        db.query(LessonProgress)
        .filter(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson_id)
        .first()
    )
    if not prog:
        prog = LessonProgress(user_id=user.id, lesson_id=lesson_id)
        db.add(prog)
    if req.completed is not None:
        prog.completed = req.completed
    if req.bookmarked is not None:
        prog.bookmarked = req.bookmarked
    if req.time_spent_seconds is not None:
        prog.time_spent_seconds += req.time_spent_seconds
    db.commit()

    # Update chapter mastery completion component
    if req.completed and lesson.topic and lesson.topic.chapter:
        ch = lesson.topic.chapter
        update_chapter_mastery(db, user.id, ch.subject_id, ch.id, completion=100.0, increment_evidence=1)

    return {"lesson_id": lesson_id, "completed": prog.completed, "bookmarked": prog.bookmarked}


# --- 4. Practice Questions & Mock Examinations ---
@router.get("/questions/practice")
def get_practice_questions(
    subject_id: Optional[int] = None,
    chapter_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.status == "published")
    if subject_id:
        q = q.filter(Question.subject_id == subject_id)
    if chapter_id:
        q = q.filter(Question.chapter_id == chapter_id)
    items = q.all()
    return [
        {
            "id": item.id,
            "subject_id": item.subject_id,
            "chapter_id": item.chapter_id,
            "question_type": item.question_type,
            "difficulty": item.difficulty,
            "marks": item.marks,
            "prompt": item.prompt,
            "options": item.options or [],
            "tags": item.tags or [],
            "source_provenance": item.source_provenance,
        }
        for item in items
    ]


@router.get("/exams")
def list_exams(db: Session = Depends(get_db)):
    exams = db.query(Examination).filter(Examination.is_published == True).all()
    return [
        {
            "id": e.id,
            "title": e.title,
            "exam_type": e.exam_type,
            "duration_minutes": e.duration_minutes,
            "total_marks": e.total_marks,
            "version": e.version,
            "question_count": len(e.question_ids or []),
            "instructions": e.instructions,
        }
        for e in exams
    ]


@router.post("/exams/{exam_id}/start")
def start_exam(
    exam_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = db.query(Examination).filter(Examination.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    questions = db.query(Question).filter(Question.id.in_(exam.question_ids or [])).all()
    q_map = {q.id: q for q in questions}
    snapshot = []
    for qid in (exam.question_ids or []):
        q = q_map.get(qid)
        if q:
            snapshot.append({
                "id": q.id,
                "subject_id": q.subject_id,
                "chapter_id": q.chapter_id,
                "question_type": q.question_type,
                "difficulty": q.difficulty,
                "marks": q.marks,
                "version": q.version,
                "prompt": q.prompt,
                "options": q.options or [],
                "correct_answer": q.correct_answer,
                "rubric_criteria": q.rubric_criteria or [],
                "explanation": q.explanation,
            })

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=exam.duration_minutes)

    attempt = ExamAttempt(
        user_id=user.id,
        examination_id=exam.id,
        paper_version=exam.version,
        paper_snapshot=snapshot,
        status="in_progress",
        started_at=now,
        expires_at=expires_at,
        max_score=sum(q["marks"] for q in snapshot),
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    # Strip answers/rubrics when sending active paper to student
    student_questions = [
        {
            "id": q["id"],
            "question_type": q["question_type"],
            "difficulty": q["difficulty"],
            "marks": q["marks"],
            "prompt": q["prompt"],
            "options": q["options"],
        }
        for q in snapshot
    ]
    return {
        "attempt_id": attempt.id,
        "exam_title": exam.title,
        "paper_version": attempt.paper_version,
        "started_at": attempt.started_at.isoformat(),
        "expires_at": attempt.expires_at.isoformat(),
        "duration_minutes": exam.duration_minutes,
        "max_score": attempt.max_score,
        "questions": student_questions,
    }


@router.put("/attempts/{attempt_id}/answers")
def save_answer(
    attempt_id: int,
    req: SaveAnswerRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = db.query(ExamAttempt).filter(ExamAttempt.id == attempt_id, ExamAttempt.user_id == user.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Exam attempt not found")
    if attempt.status != "in_progress":
        raise HTTPException(status_code=400, detail="Exam attempt already finalized")

    sub = (
        db.query(AnswerSubmission)
        .filter(AnswerSubmission.attempt_id == attempt_id, AnswerSubmission.question_id == req.question_id)
        .first()
    )
    if not sub:
        sub = AnswerSubmission(
            attempt_id=attempt_id,
            question_id=req.question_id,
            response_text=req.response_text,
        )
        db.add(sub)
    else:
        sub.response_text = req.response_text
        sub.saved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sub)
    return {
        "acknowledged": True,
        "attempt_id": attempt_id,
        "question_id": req.question_id,
        "saved_at": sub.saved_at.isoformat(),
    }


@router.post("/attempts/{attempt_id}/finalize")
def finalize_exam(
    attempt_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = db.query(ExamAttempt).filter(ExamAttempt.id == attempt_id, ExamAttempt.user_id == user.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    # Idempotent submission (Blueprint Section 3.4)
    if attempt.status == "evaluated":
        return _serialize_attempt_result(attempt)

    answers_map = {a.question_id: a for a in attempt.answers}
    total_awarded = 0.0
    max_score = 0.0

    for q_snap in attempt.paper_snapshot:
        qid = q_snap["id"]
        max_score += float(q_snap["marks"])
        sub = answers_map.get(qid)
        if not sub:
            sub = AnswerSubmission(attempt_id=attempt.id, question_id=qid, response_text="")
            db.add(sub)
            db.flush()

        ev = evaluate_answer(q_snap, sub.response_text)
        sub.marks_awarded = ev["marks_awarded"]
        sub.max_marks = ev["max_marks"]
        sub.evaluation_feedback = ev["evaluation_feedback"]
        sub.criteria_breakdown = ev["criteria_breakdown"]
        sub.confidence = ev["confidence"]
        sub.needs_human_review = ev["needs_human_review"]
        sub.evaluator_config = ev["evaluator_config"]
        total_awarded += ev["marks_awarded"]

        # Update chapter mastery accuracy
        pct = (ev["marks_awarded"] / ev["max_marks"] * 100.0) if ev["max_marks"] > 0 else 0.0
        update_chapter_mastery(
            db,
            user.id,
            q_snap["subject_id"],
            q_snap["chapter_id"],
            accuracy=pct,
            transfer=pct if q_snap["question_type"] in ("numerical", "case_study") else None,
            increment_evidence=1,
        )

    attempt.total_score = round(total_awarded, 2)
    attempt.max_score = round(max_score, 2)
    attempt.percentage = round((total_awarded / max_score * 100.0), 1) if max_score > 0 else 0.0
    attempt.submitted_at = datetime.now(timezone.utc)
    attempt.status = "evaluated"
    db.commit()
    db.refresh(attempt)
    return _serialize_attempt_result(attempt)


@router.get("/attempts/{attempt_id}/result")
def get_attempt_result(
    attempt_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = db.query(ExamAttempt).filter(ExamAttempt.id == attempt_id, ExamAttempt.user_id == user.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Exam attempt not found")
    return _serialize_attempt_result(attempt)


def _serialize_attempt_result(attempt: ExamAttempt):
    ans_map = {a.question_id: a for a in attempt.answers}
    items = []
    for q in attempt.paper_snapshot:
        a = ans_map.get(q["id"])
        items.append({
            "question_id": q["id"],
            "question_type": q["question_type"],
            "prompt": q["prompt"],
            "correct_answer": q["correct_answer"],
            "explanation": q.get("explanation", ""),
            "response_text": a.response_text if a else "",
            "marks_awarded": a.marks_awarded if a else 0.0,
            "max_marks": q["marks"],
            "evaluation_feedback": a.evaluation_feedback if a else "",
            "criteria_breakdown": a.criteria_breakdown if a else [],
            "confidence": a.confidence if a else 1.0,
            "needs_human_review": a.needs_human_review if a else False,
            "evaluator_config": a.evaluator_config if a else "",
        })
    return {
        "attempt_id": attempt.id,
        "status": attempt.status,
        "paper_version": attempt.paper_version,
        "total_score": attempt.total_score,
        "max_score": attempt.max_score,
        "percentage": attempt.percentage,
        "submitted_at": attempt.submitted_at.isoformat() if attempt.submitted_at else None,
        "questions": items,
    }


# --- 5. Planning, Study Timer & Revision ---
@router.get("/plans/current")
def get_current_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = db.query(StudyPlan).filter(StudyPlan.user_id == user.id, StudyPlan.is_active == True).first()
    if not plan:
        plan = generate_deterministic_plan(db, user.id)
    subjects = {s.id: s for s in db.query(Subject).all()}
    return {
        "id": plan.id,
        "version": plan.version,
        "rationale": plan.rationale,
        "tasks": [
            {
                "id": t.id,
                "subject_id": t.subject_id,
                "subject_code": subjects[t.subject_id].code if t.subject_id in subjects else "",
                "subject_name": subjects[t.subject_id].name if t.subject_id in subjects else "",
                "chapter_id": t.chapter_id,
                "task_type": t.task_type,
                "title": t.title,
                "scheduled_date": t.scheduled_date.isoformat(),
                "planned_minutes": t.planned_minutes,
                "actual_minutes": t.actual_minutes,
                "status": t.status,
            }
            for t in plan.tasks
        ],
    }


@router.post("/plans/generate")
def api_generate_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    generate_deterministic_plan(db, user.id)
    return get_current_plan(user, db)


@router.post("/plans/recalculate")
def api_recalculate_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    recalculate_plan(db, user.id)
    return get_current_plan(user, db)


@router.post("/tasks/{task_id}/complete")
def complete_task(
    task_id: int,
    req: CompleteTaskRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = (
        db.query(StudyTask)
        .join(StudyPlan)
        .filter(StudyTask.id == task_id, StudyPlan.user_id == user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = "completed"
    task.actual_minutes = req.actual_minutes
    task.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"task_id": task.id, "status": task.status, "actual_minutes": task.actual_minutes}


@router.post("/study-sessions")
def log_study_session(
    req: StudySessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = StudySession(
        user_id=user.id,
        subject_id=req.subject_id,
        task_id=req.task_id,
        duration_minutes=req.duration_minutes,
        ended_at=datetime.now(timezone.utc),
    )
    db.add(s)
    db.commit()
    return {"id": s.id, "duration_minutes": s.duration_minutes}


@router.get("/mastery/overview")
def api_mastery_overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_mastery_overview(db, user.id)


@router.get("/revision/due")
def get_due_revisions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = (
        db.query(RevisionItem)
        .filter(RevisionItem.user_id == user.id, RevisionItem.status == "due")
        .order_by(RevisionItem.due_date.asc())
        .all()
    )
    chapters = {c.id: c for c in db.query(Chapter).all()}
    subjects = {s.id: s for s in db.query(Subject).all()}
    return [
        {
            "id": r.id,
            "subject_code": subjects[r.subject_id].code if r.subject_id in subjects else "",
            "subject_name": subjects[r.subject_id].name if r.subject_id in subjects else "",
            "chapter_id": r.chapter_id,
            "chapter_title": chapters[r.chapter_id].title if r.chapter_id in chapters else "",
            "due_date": r.due_date.isoformat(),
            "interval_days": r.interval_days,
        }
        for r in items
    ]


@router.post("/revision/{revision_id}/complete")
def complete_revision(
    revision_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(RevisionItem).filter(RevisionItem.id == revision_id, RevisionItem.user_id == user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Revision item not found")
    # Spaced repetition: schedule next interval (3 -> 7 -> 14 days)
    item.interval_days = min(30, item.interval_days * 2)
    item.due_date = date.today() + timedelta(days=item.interval_days)
    item.last_reviewed_at = datetime.now(timezone.utc)
    db.commit()
    update_chapter_mastery(db, user.id, item.subject_id, item.chapter_id, retention=90.0, increment_evidence=1)
    return {"id": item.id, "next_due_date": item.due_date.isoformat(), "interval_days": item.interval_days}


# --- 6. AI Academic Tutor ---
@router.post("/ai/tutor/message")
def send_tutor_message(
    req: TutorMessageRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_msg = AIMessage(
        user_id=user.id,
        subject_id=req.subject_id,
        chapter_id=req.chapter_id,
        language=req.language,
        role="user",
        content=req.message,
    )
    db.add(user_msg)

    res = generate_grounded_tutor_response(
        db=db,
        query=req.message,
        subject_id=req.subject_id,
        chapter_id=req.chapter_id,
        language=req.language,
        mode=req.mode,
    )
    ai_msg = AIMessage(
        user_id=user.id,
        subject_id=req.subject_id,
        chapter_id=req.chapter_id,
        language=req.language,
        role="assistant",
        content=res["answer"],
        sources=res["sources"],
    )
    db.add(ai_msg)
    db.commit()
    return {
        "answer": res["answer"],
        "sources": res["sources"],
        "language": res["language"],
        "mode": res["mode"],
    }


@router.get("/ai/tutor/history")
def get_tutor_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    msgs = (
        db.query(AIMessage)
        .filter(AIMessage.user_id == user.id)
        .order_by(AIMessage.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "sources": m.sources or [],
            "language": m.language,
            "created_at": m.created_at.isoformat(),
        }
        for m in reversed(msgs)
    ]


# --- 7. Analytics & Admin / Content Studio ---
@router.get("/analytics/dashboard")
def student_analytics(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    mastery = get_mastery_overview(db, user.id)
    attempts = (
        db.query(ExamAttempt)
        .filter(ExamAttempt.user_id == user.id, ExamAttempt.status == "evaluated")
        .order_by(ExamAttempt.submitted_at.desc())
        .all()
    )
    sessions = db.query(StudySession).filter(StudySession.user_id == user.id).all()
    total_study_mins = sum(s.duration_minutes for s in sessions)
    plan = db.query(StudyPlan).filter(StudyPlan.user_id == user.id, StudyPlan.is_active == True).first()
    tasks = plan.tasks if plan else []
    completed_tasks = sum(1 for t in tasks if t.status == "completed")
    adherence = round((completed_tasks / len(tasks) * 100.0), 1) if tasks else 0.0

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    days_to_exam = max(0, (profile.exam_date - date.today()).days) if profile else 79

    return {
        "overall_mastery": mastery["overall_mastery"],
        "plan_adherence_pct": adherence,
        "completed_tasks": completed_tasks,
        "total_tasks": len(tasks),
        "total_study_minutes": total_study_mins,
        "days_to_exam": days_to_exam,
        "recent_attempts": [
            {
                "attempt_id": a.id,
                "total_score": a.total_score,
                "max_score": a.max_score,
                "percentage": a.percentage,
                "submitted_at": a.submitted_at.isoformat() if a.submitted_at else None,
            }
            for a in attempts[:5]
        ],
        "mastery_chapters": mastery["chapters"],
    }


@router.get("/admin/overview")
def admin_overview(db: Session = Depends(get_db)):
    return {
        "total_students": db.query(User).filter(User.role == "student").count(),
        "total_lessons": db.query(Lesson).count(),
        "published_lessons": db.query(Lesson).filter(Lesson.status == "published").count(),
        "pending_review_lessons": db.query(Lesson).filter(Lesson.status != "published").count(),
        "total_questions": db.query(Question).count(),
        "total_exam_attempts": db.query(ExamAttempt).count(),
        "active_session": "2026-27",
        "pilot_cohort_target": 15,
    }


@router.get("/admin/content")
def list_all_content(db: Session = Depends(get_db)):
    lessons = db.query(Lesson).all()
    return [
        {
            "id": l.id,
            "title": l.title,
            "language": l.language,
            "version": l.version,
            "status": l.status,
            "source_provenance": l.source_provenance,
            "author_name": l.author_name,
            "reviewer_name": l.reviewer_name,
            "updated_at": l.updated_at.isoformat() if l.updated_at else None,
        }
        for l in lessons
    ]


@router.post("/admin/content/publish")
def transition_content_status(
    req: ContentPublishRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == req.lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    allowed = {"draft", "ai_checked", "human_reviewed", "approved", "published", "archived"}
    if req.to_status not in allowed:
        raise HTTPException(status_code=400, detail="Invalid content status")

    prev = lesson.status
    lesson.status = req.to_status
    if req.to_status == "published":
        lesson.version += 1
        lesson.reviewer_name = user.full_name
    review = ContentReview(
        lesson_id=lesson.id,
        reviewer_id=user.id,
        from_status=prev,
        to_status=req.to_status,
        comments=req.comments,
    )
    db.add(review)
    db.commit()
    return {"lesson_id": lesson.id, "from_status": prev, "to_status": lesson.status, "version": lesson.version}
