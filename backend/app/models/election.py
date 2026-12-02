from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class Election(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "elections"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    scope: Mapped[str] = mapped_column(String(30), nullable=False, default="municipal")
    constituency: Mapped[str | None] = mapped_column(String(150), nullable=True)
    constituency_id: Mapped[str | None] = mapped_column(
        ForeignKey("constituencies.id", ondelete="SET NULL"),
        nullable=True,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    instructions: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="draft")
    nota_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    certification_status: Mapped[str] = mapped_column(String(30), nullable=False, default="preliminary")
    created_by_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_by_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)


class Candidate(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "candidates"

    election_id: Mapped[str] = mapped_column(
        ForeignKey("elections.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    party_or_affiliation: Mapped[str] = mapped_column(String(150), nullable=False)
    is_independent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    symbol_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    constituency_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    bio: Mapped[str] = mapped_column(Text, nullable=False)
    nomination_status: Mapped[str] = mapped_column(String(30), nullable=False, default="approved")
    ballot_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    public_disclosure_summary: Mapped[str | None] = mapped_column(Text, nullable=True)


class ElectionEligibility(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "election_eligibility"
    __table_args__ = (
        UniqueConstraint("election_id", "citizen_id", name="uq_election_citizen_eligibility"),
    )

    election_id: Mapped[str] = mapped_column(
        ForeignKey("elections.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    citizen_id: Mapped[str] = mapped_column(
        ForeignKey("citizens.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    is_eligible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    has_voted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    voted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
