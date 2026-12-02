from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, LargeBinary, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class BiometricConsentRecord(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "biometric_consent_records"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    policy_version: Mapped[str] = mapped_column(String(40), nullable=False)
    accepted: Mapped[bool] = mapped_column(Boolean, nullable=False)
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class BiometricTemplate(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "biometric_templates"
    __table_args__ = (
        UniqueConstraint("user_id", "modality", name="uq_user_biometric_modality"),
    )

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    modality: Mapped[str] = mapped_column(String(20), nullable=False)  # face | iris
    encrypted_template: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    model_version: Mapped[str] = mapped_column(String(80), nullable=False)
    quality_score: Mapped[float] = mapped_column(Float, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class VerificationSession(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "verification_sessions"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    election_id: Mapped[str] = mapped_column(
        ForeignKey("elections.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    face_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    liveness_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    iris_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    overall_status: Mapped[str] = mapped_column(String(30), nullable=False, default="in_progress")
    challenge_type: Mapped[str] = mapped_column(String(30), nullable=False)
    challenge_instruction: Mapped[str] = mapped_column(String(200), nullable=False)
    challenge_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    assistance_pathway: Mapped[str | None] = mapped_column(String(150), nullable=True)
