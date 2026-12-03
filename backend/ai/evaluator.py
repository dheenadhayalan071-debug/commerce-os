import re
from typing import Dict, Any, List


def _extract_numbers(text: str) -> List[float]:
    cleaned = text.replace(",", "").replace("₹", " ").replace("Rs.", " ").replace("Rs", " ")
    matches = re.findall(r"-?\d+(?:\.\d+)?", cleaned)
    nums = []
    for m in matches:
        try:
            nums.append(float(m))
        except ValueError:
            pass
    return nums


def evaluate_answer(question_snapshot: Dict[str, Any], response_text: str) -> Dict[str, Any]:
    """
    Deterministic & rubric-grounded evaluator following Section 8.5 & 8.6:
    - MCQ: exact match
    - Numerical (Accountancy/Economics/Math): deterministic numeric check + step-wise workings rubric
    - Descriptive/Case Study: criterion-level keyword/concept matching with confidence & human-review routing
    """
    q_type = question_snapshot.get("question_type", "mcq")
    max_marks = float(question_snapshot.get("marks", 1.0))
    correct_answer = str(question_snapshot.get("correct_answer", "")).strip()
    rubric = question_snapshot.get("rubric_criteria") or []
    resp = (response_text or "").strip()

    if not resp:
        return {
            "marks_awarded": 0.0,
            "max_marks": max_marks,
            "evaluation_feedback": "No answer submitted.",
            "criteria_breakdown": [],
            "confidence": 1.0,
            "needs_human_review": False,
            "evaluator_config": "deterministic-rubric-v1",
        }

    # 1. MCQ
    if q_type == "mcq":
        is_correct = resp.upper() == correct_answer.upper()
        awarded = max_marks if is_correct else 0.0
        return {
            "marks_awarded": awarded,
            "max_marks": max_marks,
            "evaluation_feedback": (
                "Correct! Matches the official CBSE marking scheme."
                if is_correct
                else f"Incorrect. Expected option {correct_answer}. {question_snapshot.get('explanation', '')}"
            ),
            "criteria_breakdown": [
                {
                    "criterion": "Correct option selection",
                    "awarded": awarded,
                    "max_marks": max_marks,
                    "met": is_correct,
                }
            ],
            "confidence": 1.0,
            "needs_human_review": False,
            "evaluator_config": "deterministic-mcq-v1",
        }

    # 2. Numerical (Accountancy / Economics / Math step-wise validation)
    if q_type == "numerical":
        expected_nums = _extract_numbers(correct_answer)
        student_nums = _extract_numbers(resp)
        target_val = expected_nums[-1] if expected_nums else None
        final_match = False
        if target_val is not None:
            final_match = any(abs(n - target_val) <= max(0.01, abs(target_val) * 0.005) for n in student_nums)

        criteria_results = []
        total_awarded = 0.0
        resp_lower = resp.lower()

        if rubric:
            for item in rubric:
                c_marks = float(item.get("marks", 1.0))
                keywords = item.get("keywords", [])
                is_final_step = item.get("is_final_answer", False)
                if is_final_step:
                    met = final_match
                else:
                    # Check if any keyword or intermediate number matches
                    kw_hit = any(str(kw).lower() in resp_lower for kw in keywords) if keywords else final_match
                    met = kw_hit or final_match
                awarded = c_marks if met else 0.0
                total_awarded += awarded
                criteria_results.append({
                    "criterion": item.get("criterion", "Step"),
                    "awarded": awarded,
                    "max_marks": c_marks,
                    "met": met,
                })
        else:
            total_awarded = max_marks if final_match else 0.0
            criteria_results.append({
                "criterion": f"Final numerical value ({correct_answer})",
                "awarded": total_awarded,
                "max_marks": max_marks,
                "met": final_match,
            })

        total_awarded = min(round(total_awarded, 2), max_marks)
        confidence = 0.95 if final_match else 0.72
        needs_review = confidence < 0.75 and len(resp) > 20

        feedback = (
            f"Verified numerical accuracy ({correct_answer}) with step-wise rubric."
            if final_match
            else f"Final value did not match expected ({correct_answer}). Partial step-wise marks applied where workings were detected."
        )
        return {
            "marks_awarded": total_awarded,
            "max_marks": max_marks,
            "evaluation_feedback": feedback,
            "criteria_breakdown": criteria_results,
            "confidence": confidence,
            "needs_human_review": needs_review,
            "evaluator_config": "deterministic-numerical-v1",
        }

    # 3. Descriptive / Case Study
    resp_lower = resp.lower()
    criteria_results = []
    total_awarded = 0.0
    if rubric:
        for item in rubric:
            c_marks = float(item.get("marks", 1.0))
            keywords = item.get("keywords", [])
            hits = sum(1 for kw in keywords if str(kw).lower() in resp_lower)
            if not keywords:
                met = len(resp.split()) >= 15
                awarded = c_marks if met else 0.0
            elif hits >= max(1, len(keywords) // 2):
                met = True
                awarded = c_marks
            elif hits > 0:
                met = False
                awarded = round(c_marks * 0.5, 2)
            else:
                met = False
                awarded = 0.0
            total_awarded += awarded
            criteria_results.append({
                "criterion": item.get("criterion", "Concept"),
                "awarded": awarded,
                "max_marks": c_marks,
                "met": met,
            })
    else:
        word_count = len(resp.split())
        total_awarded = round(max_marks * min(1.0, word_count / 30.0), 2)

    total_awarded = min(round(total_awarded, 2), max_marks)
    confidence = 0.70 if q_type in ("descriptive", "case_study") else 0.85
    needs_review = True  # Route descriptive answers for optional teacher/human verification per Blueprint 8.5

    return {
        "marks_awarded": total_awarded,
        "max_marks": max_marks,
        "evaluation_feedback": (
            f"Provisional rubric evaluation: {total_awarded}/{max_marks}. "
            "Descriptive responses are flagged for optional teacher review to ensure CBSE marking fidelity."
        ),
        "criteria_breakdown": criteria_results,
        "confidence": confidence,
        "needs_human_review": needs_review,
        "evaluator_config": "rubric-descriptive-v1",
    }
