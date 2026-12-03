from datetime import datetime, date, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Float, DateTime, Date, ForeignKey, JSON, UniqueConstraint
)
from sqlalchemy.orm import relationship
from backend.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


# --- 1. Identity ---
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="student", nullable=False)  # student, author, reviewer, teacher, admin, super_admin
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    academic_session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    ui_language = Column(String(10), default="en", nullable=False)  # en, hi, ta
    teaching_language = Column(String(10), default="en", nullable=False)
    exam_language = Column(String(10), default="en", nullable=False)
    target_score = Column(Integer, default=90, nullable=False)
    exam_date = Column(Date, default=date(2027, 2, 20), nullable=False)
    daily_study_minutes = Column(Integer, default=180, nullable=False)
    onboarding_completed = Column(Boolean, default=False, nullable=False)
    diagnostic_completed = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")
    selected_subjects = relationship("StudentSubject", back_populates="student", cascade="all, delete-orphan")


# --- 2. Academic & Curriculum ---
class AcademicSession(Base):
    __tablename__ = "academic_sessions"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False)  # e.g. "2026-27"
    name = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=False)
    code = Column(String(30), unique=True, nullable=False)  # ACC, BST, ECO, ENG, MAT, APMAT
    name = Column(String(120), nullable=False)
    name_hi = Column(String(120), nullable=True)
    name_ta = Column(String(120), nullable=True)
    description = Column(Text, nullable=True)
    is_core = Column(Boolean, default=True, nullable=False)
    is_optional_math = Column(Boolean, default=False, nullable=False)
    total_marks = Column(Integer, default=80, nullable=False)
    color = Column(String(30), default="indigo", nullable=False)

    chapters = relationship("Chapter", back_populates="subject", order_by="Chapter.order_index")


class StudentSubject(Base):
    __tablename__ = "student_subjects"
    __table_args__ = (UniqueConstraint("student_id", "subject_id", name="uq_student_subject"),)

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)

    student = relationship("StudentProfile", back_populates="selected_subjects")
    subject = relationship("Subject")


class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    order_index = Column(Integer, default=1, nullable=False)
    title = Column(String(200), nullable=False)
    title_hi = Column(String(200), nullable=True)
    title_ta = Column(String(200), nullable=True)
    weightage_marks = Column(Integer, default=10, nullable=False)
    estimated_minutes = Column(Integer, default=60, nullable=False)
    summary = Column(Text, nullable=True)

    subject = relationship("Subject", back_populates="chapters")
    topics = relationship("Topic", back_populates="chapter", order_by="Topic.order_index")


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    order_index = Column(Integer, default=1, nullable=False)
    title = Column(String(200), nullable=False)
    learning_objectives = Column(JSON, default=list)

    chapter = relationship("Chapter", back_populates="topics")
    lessons = relationship("Lesson", back_populates="topic")


# --- 3. Content & Governance ---
class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    language = Column(String(10), default="en", nullable=False)
    version = Column(Integer, default=1, nullable=False)
    status = Column(String(30), default="published", nullable=False)  # draft, ai_checked, human_reviewed, approved, published, archived
    source_provenance = Column(String(255), default="NCERT / CBSE 2026-27 Syllabus")
    author_name = Column(String(120), default="CBSE Academic Team")
    reviewer_name = Column(String(120), nullable=True)
    content_markdown = Column(Text, nullable=False)
    key_notes = Column(JSON, default=list)
    formulas = Column(JSON, default=list)
    video_url = Column(String(500), nullable=True)
    video_mode = Column(String(30), nullable=True)  # teacher_recorded, licensed_external, ai_visual
    estimated_minutes = Column(Integer, default=20, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    topic = relationship("Topic", back_populates="lessons")


class LessonProgress(Base):
    __tablename__ = "lesson_progress"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_user_lesson"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    lesson_id = Column(Integer, ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False)
    completed = Column(Boolean, default=False, nullable=False)
    bookmarked = Column(Boolean, default=False, nullable=False)
    time_spent_seconds = Column(Integer, default=0, nullable=False)
    last_accessed_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


# --- 4. Questions, Assessments & Examinations ---
class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="SET NULL"), nullable=True)
    question_type = Column(String(30), nullable=False)  # mcq, numerical, descriptive, case_study
    difficulty = Column(String(20), default="medium", nullable=False)  # easy, medium, hard
    marks = Column(Float, default=1.0, nullable=False)
    version = Column(Integer, default=1, nullable=False)
    status = Column(String(30), default="published", nullable=False)
    source_provenance = Column(String(255), default="CBSE SQP 2026-27")
    prompt = Column(Text, nullable=False)
    options = Column(JSON, default=list)  # for MCQ: [{"id": "A", "text": "..."}]
    correct_answer = Column(Text, nullable=False)  # Option ID for MCQ, numeric string for numerical, model answer for descriptive
    rubric_criteria = Column(JSON, default=list)  # [{"criterion": "...", "marks": 1.0, "keywords": [...]}]
    explanation = Column(Text, nullable=True)
    tags = Column(JSON, default=list)


class Examination(Base):
    __tablename__ = "examinations"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    exam_type = Column(String(30), default="mock", nullable=False)  # diagnostic, chapter_test, mock
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)
    duration_minutes = Column(Integer, default=45, nullable=False)
    total_marks = Column(Float, default=20.0, nullable=False)
    version = Column(Integer, default=1, nullable=False)
    question_ids = Column(JSON, default=list)  # ordered list of question IDs
    instructions = Column(Text, nullable=True)
    is_published = Column(Boolean, default=True, nullable=False)


class ExamAttempt(Base):
    __tablename__ = "exam_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    examination_id = Column(Integer, ForeignKey("examinations.id"), nullable=False)
    paper_version = Column(Integer, default=1, nullable=False)
    paper_snapshot = Column(JSON, nullable=False)  # immutable snapshot of questions & rubrics at start time
    status = Column(String(30), default="in_progress", nullable=False)  # in_progress, submitted, evaluated
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)  # server-authoritative expiry
    submitted_at = Column(DateTime(timezone=True), nullable=True)
    total_score = Column(Float, default=0.0, nullable=False)
    max_score = Column(Float, default=0.0, nullable=False)
    percentage = Column(Float, default=0.0, nullable=False)

    answers = relationship("AnswerSubmission", back_populates="attempt", cascade="all, delete-orphan")


class AnswerSubmission(Base):
    __tablename__ = "answer_submissions"
    __table_args__ = (UniqueConstraint("attempt_id", "question_id", name="uq_attempt_question"),)

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("exam_attempts.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, nullable=False)
    question_version = Column(Integer, default=1, nullable=False)
    response_text = Column(Text, default="", nullable=False)
    saved_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Auditable evaluation fields
    marks_awarded = Column(Float, nullable=True)
    max_marks = Column(Float, nullable=True)
    evaluation_feedback = Column(Text, nullable=True)
    criteria_breakdown = Column(JSON, default=list)
    confidence = Column(Float, nullable=True)
    needs_human_review = Column(Boolean, default=False, nullable=False)
    evaluator_config = Column(String(120), default="deterministic-rubric-v1")

    attempt = relationship("ExamAttempt", back_populates="answers")


# --- 5. Planning, Mastery & Revision ---
class StudyPlan(Base):
    __tablename__ = "study_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    version = Column(Integer, default=1, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    rationale = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    tasks = relationship("StudyTask", back_populates="plan", cascade="all, delete-orphan", order_by="StudyTask.scheduled_date")


class StudyTask(Base):
    __tablename__ = "study_tasks"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("study_plans.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    task_type = Column(String(30), default="learn", nullable=False)  # learn, practice, revision, mock
    title = Column(String(255), nullable=False)
    scheduled_date = Column(Date, nullable=False)
    planned_minutes = Column(Integer, default=45, nullable=False)
    actual_minutes = Column(Integer, default=0, nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending, completed, missed, rescheduled
    completed_at = Column(DateTime(timezone=True), nullable=True)

    plan = relationship("StudyPlan", back_populates="tasks")


class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)
    task_id = Column(Integer, ForeignKey("study_tasks.id"), nullable=True)
    duration_minutes = Column(Integer, default=0, nullable=False)
    started_at = Column(DateTime(timezone=True), default=utcnow)
    ended_at = Column(DateTime(timezone=True), nullable=True)


class TopicMastery(Base):
    __tablename__ = "topic_mastery"
    __table_args__ = (UniqueConstraint("user_id", "chapter_id", name="uq_user_chapter_mastery"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False)
    # M = 0.40A + 0.25R + 0.20C + 0.15T
    accuracy_score = Column(Float, default=0.0, nullable=False)      # A (0-100)
    retention_score = Column(Float, default=0.0, nullable=False)     # R (0-100)
    completion_score = Column(Float, default=0.0, nullable=False)    # C (0-100)
    transfer_score = Column(Float, default=0.0, nullable=False)      # T (0-100)
    mastery_score = Column(Float, default=0.0, nullable=False)       # M (0-100)
    evidence_count = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class RevisionItem(Base):
    __tablename__ = "revision_queue"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False)
    due_date = Column(Date, nullable=False)
    interval_days = Column(Integer, default=3, nullable=False)
    status = Column(String(20), default="due", nullable=False)  # due, completed
    last_reviewed_at = Column(DateTime(timezone=True), nullable=True)


# --- 6. AI Tutor & Operations ---
class AIMessage(Base):
    __tablename__ = "ai_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    language = Column(String(10), default="en", nullable=False)
    role = Column(String(20), nullable=False)  # user, assistant
    content = Column(Text, nullable=False)
    sources = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ContentReview(Base):
    __tablename__ = "content_reviews"

    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    from_status = Column(String(30), nullable=False)
    to_status = Column(String(30), nullable=False)
    comments = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
