import enum
import os
import uuid
from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, Column, DateTime, Enum, Float, ForeignKey, Integer, String, Text,
                        UniqueConstraint, create_engine)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///civic.db").replace("postgres://", "postgresql://", 1)
PG = DATABASE_URL.startswith("postgresql")
engine = create_engine(DATABASE_URL, pool_pre_ping=True,
                       connect_args={} if PG else {"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()

if PG:  # real pgvector column; SQLite falls back to a JSON list (cosine done in Python)
    from pgvector.sqlalchemy import Vector
    EmbeddingType = Vector(768)
else:
    EmbeddingType = JSON


def utcnow():
    return datetime.now(timezone.utc)


class IssueType(str, enum.Enum):
    pothole = "pothole"
    streetlight = "streetlight"
    garbage = "garbage"
    drainage = "drainage"
    water_supply = "water_supply"
    other = "other"


class Severity(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Status(str, enum.Enum):
    reported = "reported"
    in_progress = "in_progress"
    fixed = "fixed"


class Department(Base):
    __tablename__ = "departments"
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, nullable=False)
    sla_hours = Column(Integer, nullable=False)
    escalation_contact = Column(String)


class Issue(Base):
    __tablename__ = "issues"
    id = Column(Integer, primary_key=True)
    tracking_id = Column(String, unique=True, nullable=False, default=lambda: f"CIV-{uuid.uuid4().hex[:8]}")
    type = Column(Enum(IssueType), nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(Enum(Severity), nullable=False)
    status = Column(Enum(Status), nullable=False, default=Status.reported)
    address = Column(String)
    lat = Column(Float)
    lng = Column(Float)
    contact = Column(String)  # optional reporter email/phone, officer-only
    confidence = Column(Float, nullable=False, default=1.0)  # AI classification confidence
    needs_review = Column(Boolean, nullable=False, default=False)
    department_id = Column(Integer, ForeignKey("departments.id"))
    sla_due_at = Column(DateTime(timezone=True))
    escalated = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    department = relationship("Department")
    upvotes = relationship("Upvote", cascade="all, delete-orphan")
    history = relationship("StatusHistory", cascade="all, delete-orphan", order_by="StatusHistory.id")
    media = relationship("Media", cascade="all, delete-orphan")
    vector = relationship("IssueVector", uselist=False, cascade="all, delete-orphan")


class Upvote(Base):
    __tablename__ = "upvotes"
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    voter = Column(String, nullable=False)
    __table_args__ = (UniqueConstraint("issue_id", "voter"),)


class StatusHistory(Base):
    __tablename__ = "status_history"
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    status = Column(Enum(Status), nullable=False)
    changed_by = Column(String)
    note = Column(String)
    changed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Media(Base):
    __tablename__ = "media"
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    kind = Column(String, nullable=False)  # image | video
    url = Column(String, nullable=False)


class IssueVector(Base):
    __tablename__ = "issue_vectors"
    issue_id = Column(Integer, ForeignKey("issues.id"), primary_key=True)
    embedding = Column(EmbeddingType, nullable=False)


class Escalation(Base):
    __tablename__ = "escalations"
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    escalated_to = Column(String)
    reason = Column(String)
    escalated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    channel = Column(String, nullable=False)  # department | reporter | officer
    message = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    issue = relationship("Issue")
