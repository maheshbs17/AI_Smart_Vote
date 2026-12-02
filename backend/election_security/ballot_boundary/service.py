from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ai_engine.anomaly_detection.engine import record_security_indicator
from app.core.exceptions import AppError
from app.core.security import generate_token
from app.models.ballot import SecretBallot, VoteReceiptRecord
from app.models.biometrics import VerificationSession
from app.models.citizen import CitizenProfile
from app.models.election import Candidate, Election, ElectionEligibility
from app.services.audit_service import record_audit_event


def _ensure_aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


def cast_secret_ballot(
    db: Session,
    *,
    user_id: str,
    user_role: str,
    election_id: str,
    candidate_id: str,
    verification_session_id: str,
) -> VoteReceiptRecord:
    """
    Atomically validate eligibility, consume verification session, record an
    identity-separated secret ballot, mark participation, and issue a generic receipt.
    """
    now = datetime.now(UTC)

    election = db.get(Election, election_id)
    if election is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    if election.status != "open":
        raise AppError(400, "ELECTION_NOT_OPEN", "Election is not open for voting.")
    if not (_ensure_aware(election.starts_at) <= now <= _ensure_aware(election.ends_at)):
        raise AppError(400, "OUTSIDE_VOTING_WINDOW", "Voting window is not active.")

    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user_id))
    if citizen is None:
        raise AppError(403, "CITIZEN_PROFILE_MISSING", "Citizen profile not found.")
    if citizen.electoral_roll_status != "verified":
        raise AppError(403, "ELECTORAL_ROLL_UNVERIFIED", "Electoral roll verification is required.")

    # Validate verification session
    v_stmt = select(VerificationSession).where(VerificationSession.id == verification_session_id)
    if db.bind and db.bind.dialect.name != "sqlite":
        v_stmt = v_stmt.with_for_update()
    v_session = db.scalar(v_stmt)

    if v_session is None or v_session.user_id != user_id or v_session.election_id != election_id:
        raise AppError(403, "INVALID_VERIFICATION_SESSION", "Verification session is invalid.")
    if v_session.consumed_at is not None:
        record_security_indicator(
            db,
            category="duplicate_attempt",
            severity="high",
            summary=f"Verification session replay attempted on election {election_id}.",
        )
        raise AppError(409, "VERIFICATION_SESSION_CONSUMED", "Verification session already used.")
    if _ensure_aware(v_session.expires_at) <= now:
        raise AppError(401, "VERIFICATION_SESSION_EXPIRED", "Verification session has expired.")
    if v_session.overall_status != "verified":
        raise AppError(403, "BIOMETRIC_VERIFICATION_INCOMPLETE", "Identity verification is incomplete.")

    # Validate candidate or NOTA
    if candidate_id == "NOTA":
        if not election.nota_enabled:
            raise AppError(400, "NOTA_DISABLED", "NOTA is not enabled for this election.")
    else:
        cand = db.scalar(
            select(Candidate).where(
                Candidate.id == candidate_id,
                Candidate.election_id == election_id,
                Candidate.nomination_status == "approved",
            ),
        )
        if cand is None:
            raise AppError(400, "INVALID_CANDIDATE", "Selected candidate is not valid for this ballot.")

    # Lock and consume eligibility row
    e_stmt = select(ElectionEligibility).where(
        ElectionEligibility.election_id == election_id,
        ElectionEligibility.citizen_id == citizen.id,
    )
    if db.bind and db.bind.dialect.name != "sqlite":
        e_stmt = e_stmt.with_for_update()
    eligibility = db.scalar(e_stmt)

    if eligibility is None or not eligibility.is_eligible:
        raise AppError(403, "NOT_ELIGIBLE", "Citizen is not eligible for this election.")
    if eligibility.has_voted:
        record_security_indicator(
            db,
            category="duplicate_attempt",
            severity="high",
            summary=f"Duplicate ballot attempt blocked for election {election_id}.",
        )
        record_audit_event(
            db,
            actor_role=user_role,
            actor_id=user_id,
            action="BALLOT_DUPLICATE_BLOCKED",
            resource_type="election",
            resource_id=election_id,
            outcome="failure",
            detail="Duplicate ballot submission blocked.",
        )
        db.commit()
        raise AppError(409, "ALREADY_VOTED", "A vote has already been recorded for this election.")

    # Atomic writes: SecretBallot (no user_id), ElectionEligibility, VerificationSession, VoteReceiptRecord
    coarsened_window = now.strftime("%Y-%m-%dT%H:00Z")
    ballot = SecretBallot(
        election_id=election_id,
        constituency_id=election.constituency_id,
        selection_id=candidate_id,
        recorded_window=coarsened_window,
    )
    receipt = VoteReceiptRecord(
        receipt_code=f"ASV-{generate_token(8).upper()}",
        election_id=election_id,
        recorded_at=now,
    )
    eligibility.has_voted = True
    eligibility.voted_at = now
    v_session.consumed_at = now

    db.add(ballot)
    db.add(receipt)
    record_audit_event(
        db,
        actor_role=user_role,
        actor_id=user_id,
        action="BALLOT_RECORDED",
        resource_type="election",
        resource_id=election_id,
        outcome="success",
        detail="Anonymous ballot recorded and eligibility consumed.",
    )
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "ALREADY_VOTED", "Duplicate vote prevented by database constraint.") from exc

    db.refresh(receipt)
    return receipt
