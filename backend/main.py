from __future__ import annotations

import json
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, field_validator


BACKEND_DIR = Path(__file__).resolve().parent
DATA_DIR = BACKEND_DIR / "data"
NOTICES_FILE = DATA_DIR / "notices.json"
FRONTEND_DIR = BACKEND_DIR.parent / "frontend"
ALLOWED_STATUSES = {"lost", "found"}
ALLOWED_CATEGORIES = {
    "Personal Accessories",
    "Electronics",
    "Documents",
    "Keys",
    "Clothing",
    "Other",
}


class NoticeInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=80)
    status: str
    category: str
    description: str = Field(min_length=1, max_length=500)
    location: str = Field(min_length=1, max_length=100)
    incidentDate: date
    image: str | None = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        if value not in ALLOWED_STATUSES:
            raise ValueError("status must be lost or found")
        return value

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        if value not in ALLOWED_CATEGORIES:
            raise ValueError("category is not supported")
        return value

    @field_validator("title", "description", "location")
    @classmethod
    def trim_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text fields cannot be empty")
        return value

    @field_validator("image")
    @classmethod
    def validate_image(cls, value: str | None) -> str | None:
        if value is not None and len(value) > 3_000_000:
            raise ValueError("image is too large")
        return value


class Notice(NoticeInput):
    id: str
    createdAt: datetime
    resolved: bool = False


app = FastAPI(title="FetchBack API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def read_notices() -> list[dict]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not NOTICES_FILE.exists():
        return []
    try:
        content = json.loads(NOTICES_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise HTTPException(status_code=500, detail="Stored notices could not be read") from error
    if not isinstance(content, list):
        raise HTTPException(status_code=500, detail="Stored notices have an invalid format")
    return content


def write_notices(notices: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    temporary_file = NOTICES_FILE.with_suffix(".tmp")
    try:
        temporary_file.write_text(json.dumps(notices, indent=2), encoding="utf-8")
        temporary_file.replace(NOTICES_FILE)
    except OSError as error:
        raise HTTPException(status_code=500, detail="Notice could not be saved") from error


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/notices", response_model=list[Notice])
def list_notices() -> list[dict]:
    return read_notices()


@app.post("/api/notices", response_model=Notice, status_code=201)
async def create_notice(notice: NoticeInput, request: Request) -> dict:
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > 4_000_000:
        raise HTTPException(status_code=413, detail="Request is too large")

    saved_notice = {
        **notice.model_dump(mode="json"),
        "id": f"notice-{uuid4().hex}",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "resolved": False,
    }
    notices = read_notices()
    notices.insert(0, saved_notice)
    write_notices(notices)
    return saved_notice


if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
