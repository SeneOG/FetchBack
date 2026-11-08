from __future__ import annotations

import secrets
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.responses import FileResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import Base, engine, get_db, settings
from models import NoticeRequest


BACKEND_DIR = Path(__file__).resolve().parent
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


class NoticeResponse(NoticeInput):
    id: str
    createdAt: datetime
    resolved: bool


class NoticeRequestResponse(NoticeResponse):
    approvalStatus: str


app = FastAPI(title="FetchBack API", version="0.2.0")
security = HTTPBasic()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


def require_admin(credentials: HTTPBasicCredentials = Depends(security)) -> str:
    valid_username = secrets.compare_digest(credentials.username, settings.admin_username)
    valid_password = secrets.compare_digest(credentials.password, settings.admin_password)
    if not (valid_username and valid_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authentication required",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username


def to_response(record: NoticeRequest, include_approval: bool = False) -> dict:
    response = {
        "id": record.id,
        "title": record.title,
        "status": record.status,
        "category": record.category,
        "description": record.description,
        "location": record.location,
        "incidentDate": record.incident_date,
        "image": record.image,
        "createdAt": record.created_at,
        "resolved": record.resolved,
    }
    if include_approval:
        response["approvalStatus"] = record.approval_status
    return response


@app.on_event("startup")
def create_tables() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/notices", response_model=list[NoticeResponse])
def list_notices(db: Session = Depends(get_db)) -> list[dict]:
    records = db.scalars(
        select(NoticeRequest)
        .where(NoticeRequest.approval_status == "approved")
        .order_by(NoticeRequest.created_at.desc())
    ).all()
    return [to_response(record) for record in records]


@app.post("/api/notices", response_model=NoticeRequestResponse, status_code=201)
async def create_notice(
    notice: NoticeInput,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > 4_000_000:
        raise HTTPException(status_code=413, detail="Request is too large")

    record = NoticeRequest(
        id=f"notice-{uuid4().hex}",
        title=notice.title,
        status=notice.status,
        category=notice.category,
        description=notice.description,
        location=notice.location,
        incident_date=notice.incidentDate,
        image=notice.image,
        created_at=datetime.now(timezone.utc),
        resolved=False,
        approval_status="pending",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return to_response(record, include_approval=True)


@app.get("/api/admin/notice-requests", response_model=list[NoticeRequestResponse])
def list_notice_requests(
    _: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict]:
    records = db.scalars(
        select(NoticeRequest)
        .where(NoticeRequest.approval_status == "pending")
        .order_by(NoticeRequest.created_at.asc())
    ).all()
    return [to_response(record, include_approval=True) for record in records]


def update_request_status(
    notice_id: str,
    approval_status: str,
    db: Session,
) -> dict:
    record = db.get(NoticeRequest, notice_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Notice request not found")
    if record.approval_status != "pending":
        raise HTTPException(status_code=409, detail="Notice request was already reviewed")
    record.approval_status = approval_status
    db.commit()
    db.refresh(record)
    return to_response(record, include_approval=True)


@app.post("/api/admin/notice-requests/{notice_id}/approve", response_model=NoticeRequestResponse)
def approve_notice(
    notice_id: str,
    _: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    return update_request_status(notice_id, "approved", db)


@app.post("/api/admin/notice-requests/{notice_id}/reject", response_model=NoticeRequestResponse)
def reject_notice(
    notice_id: str,
    _: str = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    return update_request_status(notice_id, "rejected", db)


@app.get("/admin")
def admin_page() -> FileResponse:
    return FileResponse(BACKEND_DIR / "admin.html")


if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
