from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class CitizenProfile(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "citizens"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    date_of_birth: Mapped[str] = mapped_column(String(20), nullable=False)
    voter_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    address: Mapped[str | None] = mapped_column(String(255), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    constituency: Mapped[str | None] = mapped_column(String(150), nullable=True)
    constituency_id: Mapped[str | None] = mapped_column(
        ForeignKey("constituencies.id", ondelete="SET NULL"),
        nullable=True,
    )
    polling_station: Mapped[str | None] = mapped_column(String(150), nullable=True)
    mobile: Mapped[str | None] = mapped_column(String(32), unique=True, index=True, nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    legacy_epic_review_requested: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    epic_review_status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="not_required",
    )
    contact_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    electoral_roll_status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="pending_verification",
    )


class ElectoralRollEntry(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "electoral_roll_entries"

    voter_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    date_of_birth: Mapped[str] = mapped_column(String(20), nullable=False)
    constituency_id: Mapped[str | None] = mapped_column(
        ForeignKey("constituencies.id", ondelete="SET NULL"),
        nullable=True,
    )
    polling_station_id: Mapped[str | None] = mapped_column(
        ForeignKey("polling_stations.id", ondelete="SET NULL"),
        nullable=True,
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_eligible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    duplicate_review_flag: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
