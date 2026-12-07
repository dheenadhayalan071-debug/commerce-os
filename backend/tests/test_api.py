from fastapi.testclient import TestClient
from backend.main import app
from backend.modules.mastery.service import compute_mastery
from backend.ai.evaluator import evaluate_answer


def test_mastery_formula():
    # M = 0.40A + 0.25R + 0.20C + 0.15T
    assert compute_mastery(80, 60, 100, 80) == 79.0
    assert compute_mastery(100, 100, 100, 100) == 100.0
    assert compute_mastery(0, 0, 0, 0) == 0.0


def test_accountancy_numerical_evaluator():
    q = {
        "question_type": "numerical",
        "marks": 3.0,
        "correct_answer": "1950",
        "rubric_criteria": [
            {"criterion": "Total Drawings = 36,000", "marks": 1.0, "keywords": ["36000", "36,000"]},
            {"criterion": "Average Period = 6.5", "marks": 1.0, "keywords": ["6.5"]},
            {"criterion": "Final Interest = 1950", "marks": 1.0, "is_final_answer": True, "keywords": ["1950"]},
        ],
    }
    res = evaluate_answer(q, "Total Drawings = 36,000. Average Period = 6.5 months. Interest = ₹1,950.")
    assert res["marks_awarded"] == 3.0
    assert res["confidence"] >= 0.9


def test_end_to_end_api_flow():
    with TestClient(app) as client:
        # 1. Health
        r = client.get("/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

        # 2. Demo student login
        r = client.post("/api/v1/auth/login", json={"email": "ananya@commerce-os.edu", "password": "demo1234"})
        assert r.status_code == 200
        token = r.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Subjects
        r = client.get("/api/v1/subjects")
        assert r.status_code == 200
        subjects = r.json()
        assert len(subjects) == 6
        assert any(s["code"] == "ACC" for s in subjects)

        # 4. Current Study Plan
        r = client.get("/api/v1/plans/current", headers=headers)
        assert r.status_code == 200
        assert len(r.json()["tasks"]) > 0

        # 5. Mastery Overview
        r = client.get("/api/v1/mastery/overview", headers=headers)
        assert r.status_code == 200
        assert r.json()["formula"] == "M = 0.40A + 0.25R + 0.20C + 0.15T"

        # 6. Mock Exam Lifecycle (start -> autosave -> idempotent finalize)
        exams = client.get("/api/v1/exams").json()
        assert len(exams) >= 1
        start_res = client.post(f"/api/v1/exams/{exams[0]['id']}/start", headers=headers).json()
        attempt_id = start_res["attempt_id"]
        first_q_id = start_res["questions"][0]["id"]

        save_res = client.put(
            f"/api/v1/attempts/{attempt_id}/answers",
            headers=headers,
            json={"question_id": first_q_id, "response_text": "B"},
        )
        assert save_res.status_code == 200
        assert save_res.json()["acknowledged"] is True

        fin1 = client.post(f"/api/v1/attempts/{attempt_id}/finalize", headers=headers)
        assert fin1.status_code == 200
        # Idempotency check
        fin2 = client.post(f"/api/v1/attempts/{attempt_id}/finalize", headers=headers)
        assert fin2.status_code == 200
        assert fin1.json()["total_score"] == fin2.json()["total_score"]

        # 7. Grounded AI Tutor (Hindi & English)
        tutor_res = client.post(
            "/api/v1/ai/tutor/message",
            headers=headers,
            json={"message": "Explain Interest on Drawings formula", "language": "en", "mode": "explain"},
        )
        assert tutor_res.status_code == 200
        assert len(tutor_res.json()["sources"]) >= 1


def test_cors_is_an_explicit_allowlist():
    with TestClient(app) as client:
        allowed = client.options(
            "/api/v1/auth/login",
            headers={
                "Origin": "https://commerce-os-2027.vercel.app",
                "Access-Control-Request-Method": "POST",
            },
        )
        assert allowed.status_code == 200
        assert allowed.headers["access-control-allow-origin"] == "https://commerce-os-2027.vercel.app"
        # Credentials must never be combinable with a third-party origin.
        assert "access-control-allow-credentials" not in allowed.headers

        foreign = client.options(
            "/api/v1/auth/login",
            headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
        )
        assert "access-control-allow-origin" not in foreign.headers


def test_register_rejects_weak_passwords_and_bad_names():
    with TestClient(app) as client:
        short = client.post(
            "/api/v1/auth/register",
            json={"email": "weak@commerce-os.edu", "full_name": "W", "password": "1234567"},
        )
        assert short.status_code == 422

        blank = client.post(
            "/api/v1/auth/register",
            json={"email": "weak@commerce-os.edu", "full_name": "", "password": "longenough1"},
        )
        assert blank.status_code == 422


def test_login_is_rate_limited_per_client():
    from backend.core.ratelimit import reset

    reset()
    with TestClient(app) as client:
        codes = [
            client.post(
                "/api/v1/auth/login",
                json={"email": "ananya@commerce-os.edu", "password": "wrong-password"},
            ).status_code
            for _ in range(11)
        ]
        assert codes[:10] == [401] * 10
        assert codes[-1] == 429

        blocked = client.post(
            "/api/v1/auth/login",
            json={"email": "ananya@commerce-os.edu", "password": "demo1234"},
        )
        assert blocked.status_code == 429
        assert int(blocked.headers["retry-after"]) > 0

        # A different client is unaffected.
        other = client.post(
            "/api/v1/auth/login",
            headers={"x-forwarded-for": "198.51.100.77"},
            json={"email": "ananya@commerce-os.edu", "password": "demo1234"},
        )
        assert other.status_code == 200
    reset()
