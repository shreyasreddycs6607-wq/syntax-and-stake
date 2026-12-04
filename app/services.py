import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app import ai
from app.models import PG, Department, Escalation, Issue, IssueVector, IssueType, Notification, Status, StatusHistory, utcnow

log = logging.getLogger("civic")

DUPLICATE_DISTANCE = 0.4  # cosine distance; < 0.4 means very similar wording
REVIEW_BELOW = 0.6

TYPE_TO_DEPT = {
    IssueType.pothole: "Roads", IssueType.streetlight: "Electricity", IssueType.garbage: "Sanitation",
    IssueType.drainage: "Sanitation", IssueType.water_supply: "Water Board", IssueType.other: "General",
}
DEPARTMENTS = [("Roads", 48), ("Electricity", 12), ("Sanitation", 24), ("Water Board", 24), ("General", 72)]


def aware(dt):
    return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def seed_departments(db: Session):
    if db.query(Department).count() == 0:
        db.add_all(Department(name=n, sla_hours=h) for n, h in DEPARTMENTS)
        db.commit()


def notify(db: Session, issue: Issue, channel: str, message: str):
    """Mock delivery: stored in the notifications table + logged. ponytail: wire SMS/WhatsApp/email here."""
    db.add(Notification(issue_id=issue.id, channel=channel, message=message))
    log.info("[%s] %s: %s", channel, issue.tracking_id, message)


def route(db: Session, issue: Issue, dept: Department):
    issue.department_id = dept.id
    issue.sla_due_at = utcnow() + timedelta(hours=dept.sla_hours)
    issue.escalated = False


def find_duplicate(db: Session, vec, typ: IssueType):
    """Closest open issue of the same type, or None. pgvector on Postgres, Python cosine on SQLite."""
    open_q = db.query(Issue).join(IssueVector).filter(Issue.status != Status.fixed, Issue.type == typ)
    if PG:
        dist = IssueVector.embedding.cosine_distance(vec).label("d")
        row = open_q.add_columns(dist).order_by(dist).first()
        return row[0] if row and row[1] < DUPLICATE_DISTANCE else None
    best = min(((ai.cosine_distance(vec, i.vector.embedding), i) for i in open_q.all()), key=lambda r: r[0], default=None)
    return best[1] if best and best[0] < DUPLICATE_DISTANCE else None


def escalate(db: Session, issue: Issue, reason: str, by: str = "system"):
    dept = issue.department
    to = (dept.escalation_contact if dept else None) or "unassigned_escalation_contact"
    issue.escalated = True
    db.add(Escalation(issue_id=issue.id, escalated_to=to, reason=reason))
    db.add(StatusHistory(issue_id=issue.id, status=issue.status, changed_by=by, note=f"Escalated: {reason}"))
    notify(db, issue, "officer", f"{issue.tracking_id} escalated ({reason}) to {to}")


def check_sla() -> int:
    """Escalate every open, not-yet-escalated issue past its SLA. Run by the scheduler and the dashboard."""
    from app.models import SessionLocal
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        late = [i for i in db.query(Issue).filter(Issue.status != Status.fixed, Issue.escalated == False).all()  # noqa: E712
                if i.sla_due_at and aware(i.sla_due_at) < now]
        for i in late:
            escalate(db, i, "SLA breached")
        db.commit()
        return len(late)
    except Exception:
        db.rollback()
        log.exception("SLA check failed")
        return 0
    finally:
        db.close()
