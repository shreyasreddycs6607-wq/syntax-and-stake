import hmac
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import List, Optional

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import ai, services
from app.models import (PG, Base, Department, Issue, IssueType, IssueVector, Media, Notification, SessionLocal,
                        Severity, Status, StatusHistory, Upvote, engine)

OFFICER_TOKEN = os.getenv("OFFICER_TOKEN", "officer-dev")  # set OFFICER_TOKEN in production
UPLOAD_DIR = "uploads"
MAX_UPLOAD = 8 * 1024 * 1024
MEDIA_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
               "video/mp4": ".mp4", "video/webm": ".webm"}
os.makedirs(UPLOAD_DIR, exist_ok=True)


@asynccontextmanager
async def lifespan(app):
    if PG:
        with engine.begin() as c:
            c.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(engine)
    if 'contact' not in {c['name'] for c in inspect(engine).get_columns('issues')}:   # add the new column to databases created before it existed
        with engine.begin() as c:
            c.execute(text('ALTER TABLE issues ADD COLUMN contact VARCHAR'))
    with SessionLocal() as db:
        services.seed_departments(db)
    sched = BackgroundScheduler(timezone="UTC")
    sched.add_job(services.check_sla, "interval", minutes=5)
    sched.start()
    yield
    sched.shutdown(wait=False)


app = FastAPI(title="Civic Issue Reporter", lifespan=lifespan)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def officer(x_officer_token: str = Header(default="")):
    if not hmac.compare_digest(x_officer_token.encode(), OFFICER_TOKEN.encode()):
        raise HTTPException(401, "Officer token required")


@app.exception_handler(StarletteHTTPException)
async def _http(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def _val(request: Request, exc: RequestValidationError):
    e = exc.errors()[0]
    return JSONResponse(status_code=422, content={"error": f"{'.'.join(map(str, e['loc']))}: {e['msg']}"})


# ---------- schemas ----------
class IssueIn(BaseModel):
    description: str = Field(..., min_length=1, max_length=2000)
    voter: str = Field(..., min_length=1, max_length=100)  # anonymous client id; the reporter's own upvote
    type: Optional[IssueType] = None  # omit -> AI classifies
    severity: Optional[Severity] = None  # omit -> AI suggests
    address: Optional[str] = Field(default=None, max_length=200)
    lat: Optional[float] = Field(default=None, ge=-90, le=90)
    lng: Optional[float] = Field(default=None, ge=-180, le=180)
    contact: Optional[str] = Field(default=None, max_length=120)  # email or phone, shown to officers only


class VoteIn(BaseModel):
    voter: str = Field(..., min_length=1)


class OfficerUpdate(BaseModel):
    status: Optional[Status] = None
    department_id: Optional[int] = None
    note: Optional[str] = None


class EscalateIn(BaseModel):
    reason: Optional[str] = None


class IssueOut(BaseModel):
    tracking_id: str
    type: IssueType
    description: str
    severity: Severity
    status: Status
    address: Optional[str]
    lat: Optional[float]
    lng: Optional[float]
    upvotes: int
    created_at: datetime
    department: Optional[str]
    department_id: Optional[int]
    sla_due_at: Optional[datetime]
    overdue: bool
    escalated: bool
    needs_review: bool
    confidence: float
    media: List[str]
    contact: Optional[str] = None  # only filled for officer responses
    merged: bool = False
    timeline: List[dict] = []


def out(i: Issue, timeline=False, merged=False, officer=False) -> IssueOut:
    due = services.aware(i.sla_due_at)
    return IssueOut(
        tracking_id=i.tracking_id, type=i.type, description=i.description, severity=i.severity, status=i.status,
        address=i.address, lat=i.lat, lng=i.lng, upvotes=len(i.upvotes), created_at=i.created_at,
        department=i.department.name if i.department else None, department_id=i.department_id,
        sla_due_at=i.sla_due_at, overdue=bool(due and i.status != Status.fixed and due < datetime.now(timezone.utc)),
        escalated=i.escalated, needs_review=i.needs_review, confidence=i.confidence,
        media=[m.url for m in i.media], merged=merged, contact=i.contact if officer else None,
        timeline=[{"status": h.status, "note": h.note, "by": h.changed_by, "at": h.changed_at} for h in i.history]
        if timeline else [],
    )


def get_issue(db: Session, tid: str) -> Issue:
    i = db.query(Issue).filter(Issue.tracking_id == tid).first()
    if not i:
        raise HTTPException(404, "Issue not found")
    return i


def dept_by_name(db: Session, name: str) -> Department:
    return db.query(Department).filter(Department.name == name).one()


def add_vote(db: Session, issue: Issue, voter: str) -> bool:
    if db.query(Upvote).filter_by(issue_id=issue.id, voter=voter).first():
        return False
    db.add(Upvote(issue_id=issue.id, voter=voter))
    return True


# ---------- citizen ----------
@app.post("/issues", response_model=IssueOut, status_code=201)
def report(p: IssueIn, db: Session = Depends(get_db)):
    c = ai.classify(p.description)
    typ = p.type or IssueType(c["type"])
    sev = p.severity or Severity(c["severity"])
    confidence = 1.0 if p.type else c["confidence"]  # a human-chosen type is fully trusted
    vec = ai.embed(p.description)

    dup = services.find_duplicate(db, vec, typ) if vec else None
    if dup:  # same problem already reported: count this report as an upvote instead of a new ticket
        if add_vote(db, dup, p.voter):
            services.notify(db, dup, "department", f"Duplicate report merged into {dup.tracking_id}")
        db.commit()
        return out(dup, merged=True)

    i = Issue(type=typ, description=p.description, severity=sev, address=p.address or c["location_text"],
              lat=p.lat, lng=p.lng, contact=(p.contact or '').strip() or None, confidence=confidence, needs_review=confidence < services.REVIEW_BELOW)
    db.add(i)
    db.flush()
    i.history.append(StatusHistory(status=Status.reported, changed_by="citizen", note="Issue reported"))
    if vec:
        db.add(IssueVector(issue_id=i.id, embedding=vec))
    add_vote(db, i, p.voter)
    dept = dept_by_name(db, services.TYPE_TO_DEPT[typ])
    services.route(db, i, dept)
    services.notify(db, i, "department", f"New {typ.value} ({sev.value}) routed to {dept.name}; SLA {dept.sla_hours}h")
    db.commit()
    return out(i)


@app.get("/issues", response_model=List[IssueOut])
def list_issues(db: Session = Depends(get_db)):
    return sorted((out(i) for i in db.query(Issue).all()), key=lambda r: r.upvotes, reverse=True)


@app.get("/issues/{tracking_id}", response_model=IssueOut)
def detail(tracking_id: str, db: Session = Depends(get_db)):
    return out(get_issue(db, tracking_id), timeline=True)


@app.post("/issues/{tracking_id}/upvote", response_model=IssueOut)
def upvote(tracking_id: str, p: VoteIn, db: Session = Depends(get_db)):
    i = get_issue(db, tracking_id)
    if not add_vote(db, i, p.voter):
        raise HTTPException(409, "Already upvoted")
    db.commit()
    db.refresh(i)
    return out(i)


@app.post("/issues/{tracking_id}/media", response_model=IssueOut, status_code=201)
async def upload_media(tracking_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    i = get_issue(db, tracking_id)
    ext = MEDIA_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(415, "Only jpg, png, webp, gif, mp4 or webm files are allowed")
    data = await file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File too large (max 8 MB)")
    name = uuid.uuid4().hex + ext  # never trust the client's filename
    with open(os.path.join(UPLOAD_DIR, name), "wb") as f:
        f.write(data)
    db.add(Media(issue_id=i.id, kind=file.content_type.split("/")[0], url=f"/uploads/{name}"))
    db.commit()
    db.refresh(i)
    return out(i)


# ---------- the one officer dashboard ----------
@app.get("/officer/dashboard", dependencies=[Depends(officer)])
def dashboard(db: Session = Depends(get_db)):
    services.check_sla()  # fresh escalations without waiting for the scheduler
    db.expire_all()
    issues = [out(i, timeline=True, officer=True) for i in db.query(Issue).all()]
    rank = {"high": 0, "medium": 1, "low": 2}
    issues.sort(key=lambda r: (r.status == Status.fixed, not r.escalated, not r.overdue, rank[r.severity.value], -r.upvotes))
    open_ = [r for r in issues if r.status != Status.fixed]
    notes = db.query(Notification).order_by(Notification.id.desc()).limit(15).all()
    return {
        "stats": {"open": len(open_), "escalated": sum(r.escalated for r in open_), "overdue": sum(r.overdue for r in open_),
                  "needs_review": sum(r.needs_review for r in open_), "fixed": len(issues) - len(open_)},
        "issues": issues,
        "departments": [{"id": d.id, "name": d.name, "sla_hours": d.sla_hours} for d in db.query(Department).all()],
        "notifications": [{"tracking_id": n.issue.tracking_id, "channel": n.channel, "message": n.message,
                           "at": n.created_at} for n in notes],
    }


@app.patch("/officer/issues/{tracking_id}", response_model=IssueOut, dependencies=[Depends(officer)])
def officer_update(tracking_id: str, p: OfficerUpdate, db: Session = Depends(get_db)):
    i = get_issue(db, tracking_id)
    if p.department_id is not None:
        dept = db.get(Department, p.department_id)
        if not dept:
            raise HTTPException(404, "Department not found")
        services.route(db, i, dept)  # reassigning restarts the SLA clock
        services.notify(db, i, "department", f"{i.tracking_id} reassigned to {dept.name}")
    if p.status is not None and p.status != i.status:
        i.status = p.status
        i.history.append(StatusHistory(status=p.status, changed_by="officer", note=p.note))
        services.notify(db, i, "reporter", f"Your report {i.tracking_id} is now {p.status.value.replace('_', ' ')}")
    i.needs_review = False  # an officer has looked at it
    db.commit()
    return out(i, timeline=True, officer=True)


@app.post("/officer/issues/{tracking_id}/escalate", response_model=IssueOut, dependencies=[Depends(officer)])
def officer_escalate(tracking_id: str, p: EscalateIn, db: Session = Depends(get_db)):
    i = get_issue(db, tracking_id)
    services.escalate(db, i, p.reason or "Manual escalation by officer", by="officer")
    db.commit()
    return out(i, timeline=True, officer=True)


app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/")
def index():
    return FileResponse("static/index.html")


@app.get("/officer")
def officer_page():
    return FileResponse("static/officer.html")
