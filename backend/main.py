import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure repo root is on sys.path when Vercel deploys `root: "backend"` with `entrypoint: "main.py"`
_REPO_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from backend.core.config import settings
from backend.core.ratelimit import CredentialRateLimitMiddleware
from backend.core.database import Base, engine, SessionLocal
from backend.api.v1.router import router as v1_router
from backend.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.uses_default_secret:
        print("[startup] WARNING: default SECRET_KEY in use — set SECRET_KEY before handling real accounts.")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

# Explicit allow-list: a wildcard plus credentials lets any site replay a signed-in
# user's session. Auth here is bearer-token based, so cookies stay off entirely.
app.add_middleware(CredentialRateLimitMiddleware)
# CORS is added last so it wraps the limiter — a 429 still carries CORS headers.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "session": "2026-27",
    }


app.include_router(v1_router, prefix=settings.API_V1_PREFIX)
