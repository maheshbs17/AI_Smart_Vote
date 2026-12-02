from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.db import get_db
from app.dependencies.auth import get_current_user, require_csrf
from app.models.auth import User
from app.models.ballot import VoteReceiptRecord
from app.models.citizen import CitizenProfile
from app.models.election import Candidate, Election, ElectionEligibility
from app.models.jurisdiction import Constituency
from app.schemas.common import CastBallotRequest
from election_security.ballot_boundary.service import cast_secret_ballot
from election_security.counting_boundary.service import compute_published_results

router = APIRouter(tags=["elections"])


def _serialize_election(db: Session, el: Election, citizen: CitizenProfile | None = None) -> dict:
    candidates = db.scalars(
        select(Candidate)
        .where(Candidate.election_id == el.id, Candidate.nomination_status == "approved")
        .order_by(Candidate.ballot_order.asc()),
    ).all()

    elig = None
    if citizen:
        elig = db.scalar(
            select(ElectionEligibility).where(
                ElectionEligibility.election_id == el.id,
                ElectionEligibility.citizen_id == citizen.id,
            ),
        )

    return {
        "id": el.id,
        "title": el.title,
        "scope": el.scope,
        "constituency": el.constituency,
        "description": el.description,
        "instructions": el.instructions,
        "status": el.status,
        "notaEnabled": el.nota_enabled,
        "startsAt": el.starts_at.isoformat(),
        "endsAt": el.ends_at.isoformat(),
        "isEligible": bool(elig and elig.is_eligible) if elig else None,
        "hasVoted": bool(elig and elig.has_voted) if elig else None,
        "candidates": [
            {
                "id": c.id,
                "electionId": c.election_id,
                "name": c.name,
                "partyOrAffiliation": c.party_or_affiliation,
                "isIndependent": c.is_independent,
                "symbolName": c.symbol_name,
                "constituencyName": c.constituency_name,
                "bio": c.bio,
                "nominationStatus": c.nomination_status,
                "publicDisclosureSummary": c.public_disclosure_summary,
            }
            for c in candidates
        ],
    }


@router.get("/elections")
def list_elections(db: Session = Depends(get_db)) -> list[dict]:
    elections = db.scalars(select(Election).order_by(Election.starts_at.desc())).all()
    return [_serialize_election(db, el) for el in elections]


@router.get("/elections/{election_id}")
def get_election(election_id: str, db: Session = Depends(get_db)) -> dict:
    el = db.get(Election, election_id)
    if el is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    return _serialize_election(db, el)


@router.get("/constituencies")
def list_constituencies(db: Session = Depends(get_db)) -> list[dict]:
    items = db.scalars(select(Constituency).order_by(Constituency.state, Constituency.name)).all()
    return [
        {
            "id": c.id,
            "code": c.code,
            "name": c.name,
            "state": c.state,
            "district": c.district,
            "scope": c.scope,
        }
        for c in items
    ]


@router.post("/elections/{election_id}/ballots", status_code=201)
def submit_ballot(
    election_id: str,
    payload: CastBallotRequest,
    user: User = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    receipt = cast_secret_ballot(
        db,
        user_id=user.id,
        user_role=user.role,
        election_id=election_id,
        candidate_id=payload.candidateId,
        verification_session_id=payload.verificationSessionId,
    )
    election = db.get(Election, election_id)
    return {
        "receiptId": receipt.receipt_code,
        "electionId": election_id,
        "electionTitle": election.title if election else "",
        "constituency": election.constituency if election else None,
        "recordedAt": receipt.recorded_at.isoformat(),
        "status": "recorded",
    }


@router.get("/receipts/{receipt_id}")
def get_receipt(
    receipt_id: str,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    rec = db.scalar(select(VoteReceiptRecord).where(VoteReceiptRecord.receipt_code == receipt_id))
    if rec is None:
        raise AppError(404, "RECEIPT_NOT_FOUND", "Receipt not found.")
    el = db.get(Election, rec.election_id)
    return {
        "receiptId": rec.receipt_code,
        "electionId": rec.election_id,
        "electionTitle": el.title if el else "",
        "recordedAt": rec.recorded_at.isoformat(),
        "status": "recorded",
    }


@router.get("/elections/{election_id}/results")
def get_election_results(election_id: str, db: Session = Depends(get_db)) -> dict:
    return compute_published_results(db, election_id)
