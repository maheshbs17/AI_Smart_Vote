from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ai_engine.anomaly_detection.engine import record_security_indicator
from app.api.v1.auth.router import serialize_user_profile
from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.dependencies.auth import require_roles, require_roles_csrf
from app.models.auth import User
from app.models.citizen import CitizenProfile
from app.models.election import Candidate
from app.models.jurisdiction import PollingStation
from app.schemas.common import AssistanceRecordRequest, NominationSubmitRequest, ReportIncidentRequest
from app.services.audit_service import record_audit_event

router = APIRouter(tags=["operations"])


@router.get("/polling-officer/station")
def get_station(
    officer: User = Depends(require_roles(UserRole.POLLING_OFFICER)),
    db: Session = Depends(get_db),
) -> dict:
    station = db.scalar(select(PollingStation).where(PollingStation.assigned_officer_id == officer.id))
    if station is None:
        raise AppError(404, "STATION_NOT_ASSIGNED", "No polling station assigned to this officer.")
    return {
        "id": station.id,
        "code": station.code,
        "name": station.name,
        "constituencyId": station.constituency_id,
        "address": station.address,
        "status": station.status,
    }


@router.get("/polling-officer/voters/{voter_id}")
def lookup_voter(
    voter_id: str,
    _officer: User = Depends(require_roles(UserRole.POLLING_OFFICER)),
    db: Session = Depends(get_db),
) -> dict:
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.voter_id == voter_id))
    if citizen is None:
        raise AppError(404, "VOTER_NOT_FOUND", "Citizen not found in registry.")
    user = db.get(User, citizen.user_id)
    if user is None:
        raise AppError(404, "VOTER_NOT_FOUND", "User not found.")
    return serialize_user_profile(db, user)


@router.post("/polling-officer/assistance")
def record_assistance(
    payload: AssistanceRecordRequest,
    officer: User = Depends(require_roles_csrf(UserRole.POLLING_OFFICER)),
    db: Session = Depends(get_db),
) -> dict:
    record_audit_event(
        db,
        actor_role=officer.role,
        actor_id=officer.id,
        action="POLLING_OFFICER_ASSISTANCE",
        resource_type="assistance",
        detail=f"Authorized alternative verification pathway recorded: {payload.pathway}.",
    )
    db.commit()
    return {"recorded": True}


@router.post("/polling-officer/incidents", status_code=201)
def report_station_incident(
    payload: ReportIncidentRequest,
    officer: User = Depends(require_roles_csrf(UserRole.POLLING_OFFICER)),
    db: Session = Depends(get_db),
) -> dict:
    inc = record_security_indicator(
        db,
        category="verification_activity",
        severity=payload.severity,
        summary=payload.summary,
    )
    record_audit_event(
        db,
        actor_role=officer.role,
        actor_id=officer.id,
        action="STATION_INCIDENT_REPORTED",
        resource_type="incident",
        resource_id=inc.id,
        detail="Polling station incident reported.",
    )
    db.commit()
    return {"id": inc.id}


@router.get("/candidate/nominations")
def my_nominations(
    candidate_user: User = Depends(require_roles(UserRole.CANDIDATE)),
    db: Session = Depends(get_db),
) -> list[dict]:
    items = db.scalars(select(Candidate).where(Candidate.user_id == candidate_user.id)).all()
    return [
        {
            "id": c.id,
            "electionId": c.election_id,
            "name": c.name,
            "partyOrAffiliation": c.party_or_affiliation,
            "constituencyName": c.constituency_name,
            "bio": c.bio,
            "nominationStatus": c.nomination_status,
        }
        for c in items
    ]


@router.post("/candidate/nominations", status_code=201)
def submit_nomination(
    payload: NominationSubmitRequest,
    candidate_user: User = Depends(require_roles_csrf(UserRole.CANDIDATE)),
    db: Session = Depends(get_db),
) -> dict:
    cand = Candidate(
        election_id=payload.electionId,
        user_id=candidate_user.id,
        name=payload.name.strip(),
        party_or_affiliation=payload.partyOrAffiliation.strip(),
        constituency_name=payload.constituencyName.strip(),
        bio=payload.bio.strip(),
        nomination_status="submitted",
    )
    db.add(cand)
    db.commit()
    db.refresh(cand)
    return {
        "id": cand.id,
        "electionId": cand.election_id,
        "name": cand.name,
        "partyOrAffiliation": cand.party_or_affiliation,
        "constituencyName": cand.constituency_name,
        "bio": cand.bio,
        "nominationStatus": cand.nomination_status,
    }
