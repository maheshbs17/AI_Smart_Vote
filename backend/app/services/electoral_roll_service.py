from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.auth import User
from app.models.citizen import CitizenProfile, ElectoralRollEntry
from app.schemas.common import ElectoralRollEntryRequest
from app.services.audit_service import record_audit_event


def add_roll_entry(db: Session, actor: User, payload: ElectoralRollEntryRequest) -> ElectoralRollEntry:
    entry = ElectoralRollEntry(
        voter_id=payload.voterId,
        full_name=payload.fullName,
        date_of_birth=payload.dateOfBirth,
    )
    try:
        db.add(entry)
        db.flush()
        record_audit_event(
            db,
            actor_role=actor.role,
            actor_id=actor.id,
            action="ELECTORAL_ROLL_ENTRY_ADDED",
            resource_type="electoral_roll_entry",
            resource_id=entry.id,
            detail="Added an entry to the mock electoral roll.",
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "ROLL_ENTRY_CONFLICT", "This voter ID already appears on the mock electoral roll.") from exc
    return entry


def require_matching_roll_entry(db: Session, citizen: CitizenProfile) -> None:
    entry = db.scalar(select(ElectoralRollEntry).where(ElectoralRollEntry.voter_id == citizen.voter_id))
    if (
        entry is None
        or not entry.is_eligible
        or entry.duplicate_review_flag
        or entry.date_of_birth != citizen.date_of_birth
        or " ".join(entry.full_name.casefold().split()) != " ".join(citizen.full_name.casefold().split())
    ):
        raise AppError(409, "MOCK_ROLL_MATCH_REQUIRED", "Verification requires a matching mock roll entry for the voter ID, name, and date of birth.")
