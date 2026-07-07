import os
import secrets
from pathlib import Path

from fastapi import Header, HTTPException
from dotenv import load_dotenv


APP_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(APP_ROOT / ".env")


def _extract_bearer_token(authorization: str | None) -> str:
    if not authorization:
        return ""
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return ""
    return token.strip()


def require_api_token(
    x_api_token: str | None = Header(default=None, alias="X-API-Token"),
    authorization: str | None = Header(default=None),
):
    expected = os.getenv("MATCHER_API_TOKEN", "").strip()
    if not expected:
        raise HTTPException(status_code=500, detail="MATCHER_API_TOKEN is not configured.")

    provided = (x_api_token or "").strip() or _extract_bearer_token(authorization)
    if not provided or not secrets.compare_digest(provided, expected):
        raise HTTPException(status_code=401, detail="Invalid API token.")