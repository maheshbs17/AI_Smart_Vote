from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin, utc_now


class AuditEvent(UUIDMixin, Base):
    __tablename__ = "audit_events"

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        index=True,
        nullable=False,
    )
    actor_role: Mapped[str] = mapped_column(String(40), nullable=False)
    actor_id_masked: Mapped[str] = mapped_column(String(64), nullable=False)
    action: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    resource_type: Mapped[str] = mapped_column(String(60), nullable=False)
    resource_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    outcome: Mapped[str] = mapped_column(String(20), nullable=False)
    detail: Mapped[str] = mapped_column(Text, nullable=False)
    prev_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    event_hash: Mapped[str] = mapped_column(String(64), nullable=False)


class SecurityIncident(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "security_incidents"

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open")
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    requires_human_review: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class ResearchExperiment(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "research_experiments"

    name: Mapped[str] = mapped_column(String(150), nullable=False)
    modality: Mapped[str] = mapped_column(String(30), nullable=False)
    protocol_version: Mapped[str] = mapped_column(String(40), nullable=False)
    model_version: Mapped[str] = mapped_column(String(80), nullable=False)
    sample_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    conditions: Mapped[str] = mapped_column(Text, nullable=False)
    limitations: Mapped[str] = mapped_column(Text, nullable=False)


class ResearchMeasurement(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "research_measurements"

    experiment_id: Mapped[str] = mapped_column(
        ForeignKey("research_experiments.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    far: Mapped[float | None] = mapped_column(Float, nullable=True)
    frr: Mapped[float | None] = mapped_column(Float, nullable=True)
    apcer: Mapped[float | None] = mapped_column(Float, nullable=True)
    bpcer: Mapped[float | None] = mapped_column(Float, nullable=True)
    eer: Mapped[float | None] = mapped_column(Float, nullable=True)
    fta_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    mean_latency_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    p95_latency_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    concurrency_pass_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    duplicate_prevention_pass_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    availability_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    tp: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fp: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tn: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fn: Mapped[int | None] = mapped_column(Integer, nullable=True)
