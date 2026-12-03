from sqlalchemy.orm import Session
from backend.models.domain import TopicMastery, Chapter, Subject


def compute_mastery(accuracy: float, retention: float, completion: float, transfer: float) -> float:
    """
    Blueprint Section 8.3:
    M = 0.40A + 0.25R + 0.20C + 0.15T
    """
    m = 0.40 * accuracy + 0.25 * retention + 0.20 * completion + 0.15 * transfer
    return round(max(0.0, min(100.0, m)), 1)


def uncertainty_label(evidence_count: int) -> str:
    if evidence_count == 0:
        return "No evidence yet"
    if evidence_count < 3:
        return "Low confidence (early estimate)"
    if evidence_count < 8:
        return "Moderate confidence"
    return "High confidence"


def update_chapter_mastery(
    db: Session,
    user_id: int,
    subject_id: int,
    chapter_id: int,
    accuracy: float | None = None,
    retention: float | None = None,
    completion: float | None = None,
    transfer: float | None = None,
    increment_evidence: int = 1,
) -> TopicMastery:
    record = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == user_id, TopicMastery.chapter_id == chapter_id)
        .first()
    )
    if not record:
        record = TopicMastery(
            user_id=user_id,
            subject_id=subject_id,
            chapter_id=chapter_id,
            accuracy_score=accuracy if accuracy is not None else 0.0,
            retention_score=retention if retention is not None else 0.0,
            completion_score=completion if completion is not None else 0.0,
            transfer_score=transfer if transfer is not None else 0.0,
            evidence_count=increment_evidence,
        )
        db.add(record)
    else:
        if accuracy is not None:
            record.accuracy_score = round((record.accuracy_score + accuracy) / 2, 1) if record.evidence_count > 0 else accuracy
        if retention is not None:
            record.retention_score = round((record.retention_score + retention) / 2, 1) if record.evidence_count > 0 else retention
        if completion is not None:
            record.completion_score = max(record.completion_score, completion)
        if transfer is not None:
            record.transfer_score = round((record.transfer_score + transfer) / 2, 1) if record.evidence_count > 0 else transfer
        record.evidence_count += increment_evidence

    record.mastery_score = compute_mastery(
        record.accuracy_score,
        record.retention_score,
        record.completion_score,
        record.transfer_score,
    )
    db.commit()
    db.refresh(record)
    return record


def get_mastery_overview(db: Session, user_id: int):
    records = db.query(TopicMastery).filter(TopicMastery.user_id == user_id).all()
    chapters = {c.id: c for c in db.query(Chapter).all()}
    subjects = {s.id: s for s in db.query(Subject).all()}

    items = []
    for r in records:
        ch = chapters.get(r.chapter_id)
        sub = subjects.get(r.subject_id)
        items.append({
            "chapter_id": r.chapter_id,
            "chapter_title": ch.title if ch else f"Chapter {r.chapter_id}",
            "subject_id": r.subject_id,
            "subject_name": sub.name if sub else f"Subject {r.subject_id}",
            "subject_code": sub.code if sub else "",
            "mastery_score": r.mastery_score,
            "components": {
                "accuracy_A": r.accuracy_score,
                "retention_R": r.retention_score,
                "completion_C": r.completion_score,
                "transfer_T": r.transfer_score,
            },
            "formula": "M = 0.40A + 0.25R + 0.20C + 0.15T",
            "evidence_count": r.evidence_count,
            "confidence_label": uncertainty_label(r.evidence_count),
        })

    overall = round(sum(i["mastery_score"] for i in items) / len(items), 1) if items else 0.0
    return {
        "overall_mastery": overall,
        "formula": "M = 0.40A + 0.25R + 0.20C + 0.15T",
        "chapters": items,
    }
