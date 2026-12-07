"""Tiny in-process brute-force guard for the credential endpoints.

Serverless instances are ephemeral, so this is a per-instance speed bump rather
than a global quota — the same trade-off the Next.js routes make. It exists to
stop a single client from scripting thousands of password guesses against one
warm container.
"""

from __future__ import annotations

import time
from collections import deque
from threading import Lock

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

# endpoint suffix -> (max requests, window seconds)
RULES: dict[str, tuple[int, float]] = {
    "/auth/login": (10, 60.0),
    "/auth/register": (5, 300.0),
}

_hits: dict[tuple[str, str], deque[float]] = {}
_lock = Lock()


def reset() -> None:
    """Test hook — clears all counters."""
    with _lock:
        _hits.clear()


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class CredentialRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        rule = next((r for path, r in RULES.items() if request.url.path.endswith(path)), None)
        if rule is None or request.method != "POST":
            return await call_next(request)

        limit, window = rule
        key = (_client_ip(request), request.url.path)
        now = time.monotonic()

        with _lock:
            bucket = _hits.setdefault(key, deque())
            while bucket and now - bucket[0] > window:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, int(window - (now - bucket[0])))
                return JSONResponse(
                    {"detail": "Too many attempts. Please wait and try again."},
                    status_code=429,
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

        return await call_next(request)
