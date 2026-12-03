# CBSE Commerce OS (Class XII · 2026–27)

An independent, multilingual (**English, Hindi, Tamil**), AI-powered academic preparation platform for **CBSE Class XII Commerce** students, built from the *CBSE Commerce OS Team Engineering Blueprint v1.0*.

## Architecture

- **Frontend (`apps/student-web/`)**: Next.js 15, React 19, TypeScript, Tailwind CSS, PWA manifest, and full EN/HI/TA interface translation keys.
- **Backend (`backend/`)**: FastAPI modular monolith with SQLAlchemy ORM, versioned CBSE 2026–27 academic schema, PBKDF2 + JWT auth, deterministic study planner, mastery engine (`M = 0.40A + 0.25R + 0.20C + 0.15T`), server-authoritative mock examination engine with immutable paper snapshots, deterministic Accountancy numerical & rubric evaluator, and grounded multilingual AI tutor.
- **Database**: SQLite by default for zero-config local/sandbox runs; switchable to PostgreSQL via `DATABASE_URL`.

## Running Locally

### 1. Backend API (Port 8000)
```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
PYTHONPATH=. .venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### 2. Frontend Web App (Port 3000)
```bash
cd apps/student-web
npm install
npm run dev
```

### 3. Run Backend Tests
```bash
PYTHONPATH=. .venv/bin/pytest -v backend/tests/test_api.py
```

## Demo Accounts
- **Student**: `ananya@commerce-os.edu` / `demo1234` (auto-signed-in on preview)
- **Admin / Academic Reviewer**: `admin@commerce-os.edu` / `admin1234`
