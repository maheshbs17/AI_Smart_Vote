from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Candidate, Election, ElectionEligibility
from app.services.audit import record_event

_ALLOWED_TRANSITIONS = {
    "draft": {"under_review"},
    "under_review": {"approved"},
    "approved": {"scheduled"},
    "scheduled": {"open"},
    "open": {"closed"},
    "closed": {"counting"},
    "counting": {"results_authorized"},
    "results_authorized": {"published"},
    "published": {"archived"},
    "archived": set(),
}


def as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def transition_election(db: Session, election: Election, target_status: str, actor_user_id: UUID) -> None:
    if target_status not in _ALLOWED_TRANSITIONS.get(election.status, set()):
        raise HTTPException(status_code=409, detail="invalid_election_transition")

    now = datetime.now(UTC)
    if target_status == "scheduled":
        candidate_exists = db.scalar(select(Candidate.id).where(Candidate.election_id == election.id).limit(1))
        eligible_exists = db.scalar(
            select(ElectionEligibility.id).where(
                ElectionEligibility.election_id == election.id,
                ElectionEligibility.eligible.is_(True),
            ).limit(1)
        )
        if not candidate_exists or not eligible_exists:
            raise HTTPException(status_code=409, detail="election_needs_candidates_and_eligible_voters")
        if as_utc(election.opens_at) <= now or as_utc(election.closes_at) <= now:
            raise HTTPException(status_code=409, detail="election_schedule_must_be_in_future")
    elif target_status == "open":
        if not (as_utc(election.opens_at) <= now < as_utc(election.closes_at)):
            raise HTTPException(status_code=409, detail="election_outside_scheduled_window")

    previous_status = election.status
    election.status = target_status
    record_event(
        db,
        actor_user_id=actor_user_id,
        action="election_status_changed",
        target_type="election",
        target_id=election.id,
        safe_metadata={"from": previous_status, "to": target_status},
    )


def voter_can_view(db: Session, election_id: UUID, user_id: UUID) -> bool:
    return db.scalar(
        select(ElectionEligibility.id).where(
            ElectionEligibility.election_id == election_id,
            ElectionEligibility.user_id == user_id,
            ElectionEligibility.eligible.is_(True),
        ).limit(1)
    ) is not None
