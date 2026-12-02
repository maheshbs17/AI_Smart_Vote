# ruff: noqa: B008

from datetime import UTC, datetime

from app.api.v1.auth.router import serialize_user_profile
from app.api.v1.elections.router import _serialize_election
from app.core.exceptions import AppError
from app.core.permissions import CITIZEN_ROLES, UserRole
from app.db import get_db
from app.dependencies.auth import require_roles, require_roles_csrf
from app.models.auth import User
from app.models.biometrics import BiometricTemplate
from app.models.citizen import CitizenProfile
from app.models.election import Candidate, Election
from app.models.governance import SecurityIncident
from app.models.jurisdiction import Constituency, PollingStation
from app.schemas.common import (
    CreateCandidateRequest,
    CreateElectionRequest,
    ElectoralRollEntryRequest,
    UpdateVoterRequest,
)
from app.services.audit_service import record_audit_event
from app.services.electoral_roll_service import (
    add_roll_entry,
    require_matching_roll_entry,
)
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

router = APIRouter(prefix="/admin", tags=["admin"])
_auth_guard = require_roles(UserRole.ELECTION_AUTHORITY, UserRole.ADMINISTRATOR)
_auth_csrf_guard = require_roles_csrf(UserRole.ELECTION_AUTHORITY, UserRole.ADMINISTRATOR)


@router.get("/overview")
def admin_overview(
    _user: User = Depends(_auth_guard),
    db: Session = Depends(get_db),
) -> dict:
    return {
        "registeredVoters": db.scalar(select(func.count(CitizenProfile.id))) or 0,
        "eligibleVoters": db.scalar(
            select(func.count(CitizenProfile.id)).where(
                CitizenProfile.electoral_roll_status == "verified",
            ),
        )
        or 0,
        "totalConstituencies": db.scalar(select(func.count(Constituency.id))) or 0,
        "pollingStations": db.scalar(select(func.count(PollingStation.id))) or 0,
        "activeElections": db.scalar(select(func.count(Election.id)).where(Election.status == "open")) or 0,
        "upcomingElections": db.scalar(select(func.count(Election.id)).where(Election.status == "upcoming")) or 0,
        "completedElections": db.scalar(
            select(func.count(Election.id)).where(Election.status.in_(["closed", "published"])),
        )
        or 0,
        "biometricEnrolledCount": db.scalar(select(func.count(BiometricTemplate.id))) or 0,
        "verificationFailures24h": 0,
        "securityAlertsOpen": db.scalar(
            select(func.count(SecurityIncident.id)).where(SecurityIncident.status == "open"),
        )
        or 0,
        "systemHealth": "healthy",
    }


@router.get("/voters")
def list_voters(
    _user: User = Depends(_auth_guard),
    db: Session = Depends(get_db),
) -> list[dict]:
    users = db.scalars(
        select(User).where(User.role.in_([UserRole.CITIZEN.value, UserRole.VOTER.value])),
    ).all()
    return [serialize_user_profile(db, u) for u in users]


@router.patch("/voters/{voter_id}")
def update_voter(
    voter_id: str,
    payload: UpdateVoterRequest,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    user = db.scalar(select(User).where(User.id == voter_id).with_for_update())
    if user is None or user.role not in CITIZEN_ROLES:
        raise AppError(404, "VOTER_NOT_FOUND", "Voter user record not found.")
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    if payload.electoralRollStatus == "verified":
        if citizen is None or not user.is_active or payload.isActive is False:
            raise AppError(409, "ACTIVE_CITIZEN_REQUIRED", "Only active citizen profiles can be verified.")
        require_matching_roll_entry(db, citizen)

    if payload.isActive is not None:
        user.is_active = payload.isActive
    if citizen:
        if payload.electoralRollStatus is not None:
            citizen.electoral_roll_status = payload.electoralRollStatus
        if payload.pollingStation is not None:
            citizen.polling_station = payload.pollingStation
        if payload.constituency is not None:
            citizen.constituency = payload.constituency

    record_audit_event(
        db,
        actor_role=actor.role,
        actor_id=actor.id,
        action="ELECTORAL_ROLL_VERIFIED" if payload.electoralRollStatus == "verified" else "VOTER_UPDATED",
        resource_type="voter",
        resource_id=user.id,
        detail="Updated voter status or electoral roll metadata.",
    )
    db.commit()
    return serialize_user_profile(db, user)


@router.post("/electoral-roll", status_code=201)
def create_electoral_roll_entry(
    payload: ElectoralRollEntryRequest,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    entry = add_roll_entry(db, actor, payload)
    return {"id": entry.id, "voterId": entry.voter_id}


@router.get("/elections")
def list_admin_elections(
    _user: User = Depends(_auth_guard),
    db: Session = Depends(get_db),
) -> list[dict]:
    elections = db.scalars(select(Election).order_by(Election.created_at.desc())).all()
    return [_serialize_election(db, el) for el in elections]


@router.post("/elections", status_code=201)
def create_election(
    payload: CreateElectionRequest,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    el = Election(
        title=payload.title.strip(),
        scope=payload.scope,
        constituency=payload.constituency,
        description=payload.description.strip(),
        instructions=payload.instructions.strip(),
        status="open",
        nota_enabled=payload.notaEnabled,
        starts_at=datetime.fromisoformat(payload.startsAt),
        ends_at=datetime.fromisoformat(payload.endsAt),
        created_by_id=actor.id,
    )
    db.add(el)
    db.flush()
    record_audit_event(
        db,
        actor_role=actor.role,
        actor_id=actor.id,
        action="ELECTION_CREATED",
        resource_type="election",
        resource_id=el.id,
        detail=f"Created {el.scope} election '{el.title}'.",
    )
    db.commit()
    return _serialize_election(db, el)


@router.post("/elections/{election_id}/close")
def close_election(
    election_id: str,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    el = db.get(Election, election_id)
    if el is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    if el.status != "open":
        raise AppError(400, "INVALID_STATE_TRANSITION", "Only open elections can be closed.")
    el.status = "closed"
    el.closed_at = datetime.now(UTC)
    record_audit_event(
        db,
        actor_role=actor.role,
        actor_id=actor.id,
        action="ELECTION_CLOSED",
        resource_type="election",
        resource_id=el.id,
        detail="Election closed.",
    )
    db.commit()
    return _serialize_election(db, el)


@router.post("/elections/{election_id}/publish-results")
def publish_results(
    election_id: str,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    el = db.get(Election, election_id)
    if el is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    if el.status != "closed":
        raise AppError(400, "INVALID_STATE_TRANSITION", "Results can only be published after closure.")
    el.status = "published"
    el.certification_status = "published"
    el.published_at = datetime.now(UTC)
    record_audit_event(
        db,
        actor_role=actor.role,
        actor_id=actor.id,
        action="RESULTS_PUBLISHED",
        resource_type="election",
        resource_id=el.id,
        detail="Election results authorized for publication.",
    )
    db.commit()
    return _serialize_election(db, el)


@router.post("/elections/{election_id}/candidates", status_code=201)
def add_candidate(
    election_id: str,
    payload: CreateCandidateRequest,
    actor: User = Depends(_auth_csrf_guard),
    db: Session = Depends(get_db),
) -> dict:
    el = db.get(Election, election_id)
    if el is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    if el.status in {"closed", "published"}:
        raise AppError(400, "ELECTION_LOCKED", "Cannot modify candidates after closure.")
    cand = Candidate(
        election_id=election_id,
        name=payload.name.strip(),
        party_or_affiliation=payload.partyOrAffiliation.strip(),
        bio=payload.bio.strip(),
        constituency_name=payload.constituencyName,
        is_independent=payload.isIndependent,
        nomination_status="approved",
    )
    db.add(cand)
    db.flush()
    record_audit_event(
        db,
        actor_role=actor.role,
        actor_id=actor.id,
        action="CANDIDATE_ADDED",
        resource_type="candidate",
        resource_id=cand.id,
        detail=f"Added candidate '{cand.name}' to election {election_id}.",
    )
    db.commit()
    return {
        "id": cand.id,
        "electionId": cand.election_id,
        "name": cand.name,
        "partyOrAffiliation": cand.party_or_affiliation,
        "bio": cand.bio,
    }


@router.get("/constituencies")
def list_admin_constituencies(
    _user: User = Depends(_auth_guard),
    db: Session = Depends(get_db),
) -> list[dict]:
    items = db.scalars(select(Constituency)).all()
    return [
        {"id": c.id, "code": c.code, "name": c.name, "state": c.state, "district": c.district, "scope": c.scope}
        for c in items
    ]


@router.get("/polling-stations")
def list_polling_stations(
    _user: User = Depends(_auth_guard),
    db: Session = Depends(get_db),
) -> list[dict]:
    items = db.scalars(select(PollingStation)).all()
    return [
        {
            "id": p.id,
            "code": p.code,
            "name": p.name,
            "constituencyId": p.constituency_id,
            "address": p.address,
            "status": p.status,
        }
        for p in items
    ]

