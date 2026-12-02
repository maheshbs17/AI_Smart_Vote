from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class Constituency(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "constituencies"

    code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    state: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    district: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    scope: Mapped[str] = mapped_column(String(30), nullable=False, default="municipal")


class PollingStation(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "polling_stations"

    code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    constituency_id: Mapped[str] = mapped_column(
        ForeignKey("constituencies.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="scheduled")
    assigned_officer_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
