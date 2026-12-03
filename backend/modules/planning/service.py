from datetime import date, timedelta
from typing import List
from sqlalchemy.orm import Session
from backend.models.domain import (
    StudyPlan, StudyTask, StudentProfile, StudentSubject, Chapter, Subject, TopicMastery
)


def generate_deterministic_plan(db: Session, user_id: int, days_horizon: int = 7) -> StudyPlan:
    """
    Deterministic study-plan generator:
    - Respects student's selected subjects, daily_study_minutes, and exam_date
    - Prioritises chapters with lower mastery & higher CBSE weightage
    - Schedules non-conflicting daily blocks (Learn -> Practice -> Revision)
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    daily_minutes = profile.daily_study_minutes if profile else 180
    exam_date = profile.exam_date if profile else date(2027, 2, 20)

    selected_sub_ids = []
    if profile:
        selected_sub_ids = [
            ss.subject_id for ss in db.query(StudentSubject).filter(StudentSubject.student_id == profile.id).all()
        ]
    if not selected_sub_ids:
        selected_sub_ids = [s.id for s in db.query(Subject).filter(Subject.is_core == True).all()]

    # Deactivate previous active plans
    db.query(StudyPlan).filter(StudyPlan.user_id == user_id, StudyPlan.is_active == True).update({"is_active": False})
    prev_count = db.query(StudyPlan).filter(StudyPlan.user_id == user_id).count()

    chapters = (
        db.query(Chapter)
        .filter(Chapter.subject_id.in_(selected_sub_ids))
        .order_by(Chapter.weightage_marks.desc(), Chapter.order_index.asc())
        .all()
    )
    mastery_map = {
        m.chapter_id: m.mastery_score
        for m in db.query(TopicMastery).filter(TopicMastery.user_id == user_id).all()
    }

    # Priority score: lower mastery + higher CBSE board weightage first
    chapters.sort(key=lambda c: (mastery_map.get(c.id, 0.0) - c.weightage_marks * 1.5))

    days_to_exam = max(1, (exam_date - date.today()).days)
    rationale = (
        f"Deterministic 7-day plan calibrated for {daily_minutes} mins/day across {len(selected_sub_ids)} subjects "
        f"({days_to_exam} days to CBSE Board Exam). High-weightage, lower-mastery chapters are prioritised first "
        "with spaced practice and revision slots."
    )

    plan = StudyPlan(
        user_id=user_id,
        version=prev_count + 1,
        is_active=True,
        rationale=rationale,
    )
    db.add(plan)
    db.flush()

    today = date.today()
    ch_idx = 0
    task_types = ["learn", "practice", "revision"]

    for day_offset in range(days_horizon):
        sched_date = today + timedelta(days=day_offset)
        remaining_mins = daily_minutes
        slot = 0
        while remaining_mins >= 35 and chapters:
            ch = chapters[ch_idx % len(chapters)]
            t_type = task_types[(day_offset + slot) % len(task_types)]
            block_mins = min(50 if t_type == "learn" else 40, remaining_mins)
            verb = {"learn": "Study", "practice": "Practice Questions", "revision": "Spaced Revision"}[t_type]
            task = StudyTask(
                plan_id=plan.id,
                subject_id=ch.subject_id,
                chapter_id=ch.id,
                task_type=t_type,
                title=f"{verb}: {ch.title}",
                scheduled_date=sched_date,
                planned_minutes=block_mins,
                status="pending",
            )
            db.add(task)
            remaining_mins -= block_mins
            ch_idx += 1
            slot += 1
            if slot >= 4:  # Cap at 4 focused blocks/day for student wellbeing
                break

    db.commit()
    db.refresh(plan)
    return plan


def recalculate_plan(db: Session, user_id: int) -> StudyPlan:
    """
    Adaptive rescheduler:
    Marks past-due pending tasks as missed/rescheduled and generates a fresh updated schedule.
    """
    active_plan = (
        db.query(StudyPlan)
        .filter(StudyPlan.user_id == user_id, StudyPlan.is_active == True)
        .first()
    )
    today = date.today()
    if active_plan:
        for t in active_plan.tasks:
            if t.status == "pending" and t.scheduled_date < today:
                t.status = "rescheduled"
        db.commit()
    return generate_deterministic_plan(db, user_id)
