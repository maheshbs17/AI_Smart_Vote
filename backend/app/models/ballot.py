from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, UUIDMixin, utc_now


class SecretBallot(UUIDMixin, Base):
    """Secret ballot storage strictly separated from citizen/user identifiers."""

    __tablename__ = "secret_ballots"

    election_id: Mapped[str] = mapped_column(
        ForeignKey("elections.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    constituency_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    # Candidate ID or "NOTA"
    selection_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    # Coarsened window (hourly) to reduce timestamp correlation
    recorded_window: Mapped[str] = mapped_column(String(32), nullable=False)


class VoteReceiptRecord(UUIDMixin, Base):
    """Generic participation receipt with zero candidate or voter linkage."""

    __tablename__ = "vote_receipts"

    receipt_code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    election_id: Mapped[str] = mapped_column(
        ForeignKey("elections.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
