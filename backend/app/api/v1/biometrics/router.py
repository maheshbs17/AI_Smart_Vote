# ruff: noqa: B008

import secrets
from datetime import UTC, datetime, timedelta

import numpy as np
from ai_engine.face_recognition.engine import ArcFaceEngine, cosine_similarity
from ai_engine.iris_recognition.engine import IrisEngine, compare_templates
from ai_engine.liveness_detection.engine import LivenessEngine
from ai_engine.multimodal_verification.engine import resolve_multimodal_status
from ai_engine.preprocessing.image_quality import (
    assess_image_quality,
    decode_base64_image,
)
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.permissions import CITIZEN_ROLES
from app.core.security import decrypt_template, encrypt_template, rate_limiter
from app.db import get_db
from app.dependencies.auth import get_current_user, require_csrf, require_roles_csrf
from app.models.auth import User
from app.models.biometrics import (
    BiometricConsentRecord,
    BiometricTemplate,
    VerificationSession,
)
from app.models.citizen import CitizenProfile
from app.models.election import Election, ElectionEligibility
from app.schemas.common import (
    BiometricEnrollmentRequest,
    BiometricSampleRequest,
    ConsentRequest,
    LivenessSampleRequest,
    VerificationStartRequest,
)
from app.services.audit_service import record_audit_event
from fastapi import APIRouter, Depends
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

router = APIRouter(tags=["biometrics"])

_face_engine = ArcFaceEngine()
_liveness_engine = LivenessEngine()
_iris_engine = IrisEngine()
_citizen_write = Depends(require_roles_csrf(*CITIZEN_ROLES))
_CONSENT_POLICY_VERSION = "2026.1"

_CHALLENGES = [
    ("blink", "Blink your eyes naturally twice"),
    ("turn_left", "Turn your head gently to the left"),
    ("turn_right", "Turn your head gently to the right"),
]


def _serialize_session(session: VerificationSession, citizen: CitizenProfile | None) -> dict:
    return {
        "sessionId": session.id,
        "electionId": session.election_id,
        "expiresAt": session.expires_at.isoformat(),
        "faceStatus": session.face_status,
        "livenessStatus": session.liveness_status,
        "irisStatus": session.iris_status,
        "overallStatus": session.overall_status,
        "electoralRollEligible": bool(citizen and citizen.electoral_roll_status == "verified"),
        "constituencyEligible": True,
        "assistancePathwayAvailable": True,
        "challenge": {
            "type": session.challenge_type,
            "instruction": session.challenge_instruction,
            "expiresAt": session.challenge_expires_at.isoformat(),
            "durationSeconds": get_settings().liveness_challenge_ttl_seconds,
        },
    }


@router.post("/consents")
def record_consent(
    payload: ConsentRequest,
    user: User = _citizen_write,
    db: Session = Depends(get_db),
) -> dict:
    if payload.policyVersion != _CONSENT_POLICY_VERSION:
        raise AppError(422, "UNSUPPORTED_CONSENT_POLICY", "Review the current biometric consent policy before continuing.")
    _lock_user(db, user.id)
    if not payload.accepted:
        _revoke_biometrics(db, user.id)
    record = BiometricConsentRecord(
        user_id=user.id,
        policy_version=payload.policyVersion,
        accepted=payload.accepted,
    )
    db.add(record)
    record_audit_event(
        db,
        actor_role=user.role,
        actor_id=user.id,
        action="BIOMETRIC_CONSENT_RECORDED",
        resource_type="consent",
        detail=f"Consent accepted={payload.accepted} policy={payload.policyVersion}.",
    )
    db.commit()
    db.refresh(record)
    return {
        "consentGranted": record.accepted,
        "policyVersion": record.policy_version,
        "timestamp": record.created_at.isoformat(),
    }


@router.delete("/biometrics")
def withdraw_and_delete_biometrics(
    user: User = _citizen_write,
    db: Session = Depends(get_db),
) -> dict:
    _lock_user(db, user.id)
    _revoke_biometrics(db, user.id)
    record_audit_event(
        db,
        actor_role=user.role,
        actor_id=user.id,
        action="BIOMETRIC_TEMPLATES_DELETED",
        resource_type="biometrics",
        detail="Biometric consent withdrawn and templates deleted.",
    )
    db.commit()
    return {"deleted": True}


def _lock_user(db: Session, user_id: str) -> None:
    db.execute(select(User.id).where(User.id == user_id).with_for_update()).scalar_one()


def _revoke_biometrics(db: Session, user_id: str) -> None:
    now = datetime.now(UTC)
    db.execute(
        update(BiometricConsentRecord)
        .where(BiometricConsentRecord.user_id == user_id, BiometricConsentRecord.withdrawn_at.is_(None))
        .values(withdrawn_at=now, accepted=False),
    )
    db.execute(delete(BiometricTemplate).where(BiometricTemplate.user_id == user_id))
    db.execute(
        update(VerificationSession)
        .where(VerificationSession.user_id == user_id, VerificationSession.consumed_at.is_(None))
        .values(expires_at=now, overall_status="expired"),
    )


def _require_enrollment_consent(db: Session, user_id: str) -> str:
    consent = db.execute(
        select(BiometricConsentRecord.id, BiometricConsentRecord.accepted, BiometricConsentRecord.withdrawn_at)
        .where(BiometricConsentRecord.user_id == user_id)
        .order_by(BiometricConsentRecord.created_at.desc())
        .limit(1),
    ).one_or_none()
    if consent is None or not consent.accepted or consent.withdrawn_at is not None:
        raise AppError(403, "BIOMETRIC_CONSENT_REQUIRED", "Active biometric consent is required before enrollment.")
    return consent.id


@router.post("/biometrics/enrollment")
def enroll_biometric(
    payload: BiometricEnrollmentRequest,
    user: User = _citizen_write,
    db: Session = Depends(get_db),
) -> dict:
    consent_id = _require_enrollment_consent(db, user.id)
    rate_limiter.check(f"biometric-enrollment:{user.id}", limit=5)
    if payload.modality == "face" and not _face_engine.is_available:
        raise AppError(503, "FACE_ENROLLMENT_FAILED", "Face enrollment requires configured ArcFace and face detector models.")
    if payload.modality == "iris" and not _iris_engine.is_configured:
        raise AppError(503, "IRIS_ENROLLMENT_UNAVAILABLE", "Iris enrollment requires Open-IRIS and an approved infrared camera.")

    img = decode_base64_image(payload.imageBase64)
    quality = assess_image_quality(img)
    if not quality.ok:
        raise AppError(422, "INSUFFICIENT_IMAGE_QUALITY", quality.reason)

    if payload.modality == "face":
        res = _face_engine.extract_embedding(img, quality.quality_score)
        if res.status != "passed" or res.embedding is None:
            raise AppError(503 if res.status == "unavailable" else 422, "FACE_ENROLLMENT_FAILED", res.detail)
        template = res.embedding.tobytes()
        model_ver = res.model_version
    else:
        iris = _iris_engine.extract_template(img)
        if iris.status != "extracted" or iris.template is None:
            code = "IRIS_ENROLLMENT_UNAVAILABLE" if iris.status == "unavailable" else "IRIS_ENROLLMENT_REJECTED"
            raise AppError(503 if iris.status == "unavailable" else 422, code, iris.detail)
        template = iris.template
        model_ver = iris.model_version

    encrypted = encrypt_template(template)
    _lock_user(db, user.id)
    if _require_enrollment_consent(db, user.id) != consent_id:
        raise AppError(409, "BIOMETRIC_CONSENT_CHANGED", "Consent changed during enrollment. Please try again.")
    existing = db.scalar(
        select(BiometricTemplate).where(
            BiometricTemplate.user_id == user.id,
            BiometricTemplate.modality == payload.modality,
        ),
    )
    if existing:
        existing.encrypted_template = encrypted
        existing.model_version = model_ver
        existing.quality_score = quality.quality_score
        existing.is_active = True
    else:
        db.add(
            BiometricTemplate(
                user_id=user.id,
                modality=payload.modality,
                encrypted_template=encrypted,
                model_version=model_ver,
                quality_score=quality.quality_score,
                is_active=True,
            ),
        )
    record_audit_event(
        db,
        actor_role=user.role,
        actor_id=user.id,
        action="BIOMETRIC_ENROLLED",
        resource_type="biometrics",
        detail=f"Enrolled {payload.modality} template.",
    )
    db.commit()
    return {
        "enrolled": True,
        "modality": payload.modality,
        "qualityScore": quality.quality_score,
        "modelVersion": model_ver,
        "detail": "Template enrolled and encrypted.",
    }


@router.post("/verification-sessions")
def start_verification_session(
    payload: VerificationStartRequest,
    user: User = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    election = db.get(Election, payload.electionId)
    if election is None or election.status != "open":
        raise AppError(400, "ELECTION_NOT_OPEN", "Election is not open for verification.")

    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    if citizen is None:
        raise AppError(403, "CITIZEN_PROFILE_MISSING", "Citizen profile not found.")
    eligibility = db.scalar(
        select(ElectionEligibility).where(
            ElectionEligibility.election_id == election.id,
            ElectionEligibility.citizen_id == citizen.id,
        ),
    )
    if eligibility is None or not eligibility.is_eligible or eligibility.has_voted:
        raise AppError(403, "NOT_ELIGIBLE", "Citizen is not eligible or has already voted.")

    settings = get_settings()
    now = datetime.now(UTC)
    c_type, c_instr = secrets.choice(_CHALLENGES)

    session = VerificationSession(
        user_id=user.id,
        election_id=election.id,
        expires_at=now + timedelta(minutes=settings.verification_session_ttl_minutes),
        challenge_type=c_type,
        challenge_instruction=c_instr,
        challenge_expires_at=now + timedelta(seconds=settings.liveness_challenge_ttl_seconds),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return _serialize_session(session, citizen)


@router.get("/verification-sessions/{session_id}")
def get_verification_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    session = db.get(VerificationSession, session_id)
    if session is None or session.user_id != user.id:
        raise AppError(404, "SESSION_NOT_FOUND", "Verification session not found.")
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    return _serialize_session(session, citizen)


def _get_owned_session(db: Session, session_id: str, user_id: str) -> VerificationSession:
    session = db.get(VerificationSession, session_id)
    if session is None or session.user_id != user_id:
        raise AppError(404, "SESSION_NOT_FOUND", "Verification session not found.")
    exp = session.expires_at if session.expires_at.tzinfo else session.expires_at.replace(tzinfo=UTC)
    if exp <= datetime.now(UTC):
        session.overall_status = "expired"
        db.commit()
        raise AppError(401, "SESSION_EXPIRED", "Verification session has expired.")
    return session


@router.post("/verification-sessions/{session_id}/face")
def verify_face(
    session_id: str,
    payload: BiometricSampleRequest,
    user: User = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    session = _get_owned_session(db, session_id, user.id)
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    img = decode_base64_image(payload.imageBase64)
    quality = assess_image_quality(img)
    if not quality.ok:
        session.face_status = "failed"
        session.overall_status = "failed"
        db.commit()
        return {
            "passed": False,
            "status": "failed",
            "detail": quality.reason,
            "qualityScore": quality.quality_score,
            "session": _serialize_session(session, citizen),
        }

    res = _face_engine.extract_embedding(img, quality.quality_score)
    if res.status != "passed" or res.embedding is None:
        session.face_status = "unavailable" if res.status == "unavailable" else "failed"
        session.overall_status = session.face_status
        db.commit()
        return {
            "passed": False,
            "status": session.face_status,
            "detail": res.detail,
            "session": _serialize_session(session, citizen),
        }

    enrolled = db.scalar(
        select(BiometricTemplate).where(
            BiometricTemplate.user_id == user.id,
            BiometricTemplate.modality == "face",
            BiometricTemplate.is_active.is_(True),
        ),
    )
    if enrolled is None or enrolled.model_version != res.model_version:
        session.face_status = "failed"
        session.overall_status = "failed"
        db.commit()
        return {
            "passed": False,
            "status": "failed",
            "detail": "Enroll a face template with the current biometric models before verification.",
            "session": _serialize_session(session, citizen),
        }

    stored_emb = np.frombuffer(decrypt_template(enrolled.encrypted_template), dtype=np.float32)
    passed = res.embedding.shape == stored_emb.shape and (
        cosine_similarity(res.embedding, stored_emb) >= get_settings().face_similarity_threshold
    )
    session.face_status = "passed" if passed else "failed"
    session.overall_status = resolve_multimodal_status(
        session.face_status, session.liveness_status, session.iris_status, session.assistance_pathway,
    )
    db.commit()
    return {
        "passed": passed,
        "status": session.face_status,
        "detail": "Face matched." if passed else "Face did not meet verification threshold.",
        "qualityScore": quality.quality_score,
        "modelVersion": res.model_version,
        "session": _serialize_session(session, citizen),
    }


@router.post("/verification-sessions/{session_id}/liveness")
def verify_liveness(
    session_id: str,
    payload: LivenessSampleRequest,
    user: User = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    session = _get_owned_session(db, session_id, user.id)
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    c_exp = (
        session.challenge_expires_at
        if session.challenge_expires_at.tzinfo
        else session.challenge_expires_at.replace(tzinfo=UTC)
    )
    if c_exp <= datetime.now(UTC):
        session.liveness_status = "failed"
        session.overall_status = "expired"
        db.commit()
        return {
            "passed": False,
            "status": "failed",
            "detail": "Liveness challenge expired.",
            "session": _serialize_session(session, citizen),
        }

    frames = [decode_base64_image(f) for f in payload.framesBase64]
    res = _liveness_engine.evaluate_challenge(session.challenge_type, frames)
    session.liveness_status = res.status
    session.overall_status = resolve_multimodal_status(
        session.face_status, session.liveness_status, session.iris_status, session.assistance_pathway,
    )
    db.commit()
    return {
        "passed": res.status == "passed",
        "status": res.status,
        "detail": res.detail,
        "session": _serialize_session(session, citizen),
    }


@router.post("/verification-sessions/{session_id}/iris")
def verify_iris(
    session_id: str,
    payload: BiometricSampleRequest,
    user: User = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    session = _get_owned_session(db, session_id, user.id)
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    img = decode_base64_image(payload.imageBase64)
    res = _iris_engine.extract_template(img)
    detail = res.detail
    session.iris_status = "unavailable" if res.status == "unavailable" else "failed"
    if res.status == "extracted" and res.template is not None:
        enrolled = db.scalar(
            select(BiometricTemplate).where(
                BiometricTemplate.user_id == user.id,
                BiometricTemplate.modality == "iris",
                BiometricTemplate.is_active.is_(True),
            ),
        )
        if enrolled is None or enrolled.model_version != res.model_version:
            detail = "Enroll an iris template with the current biometric models before verification."
        else:
            distance = compare_templates(res.template, decrypt_template(enrolled.encrypted_template))
            if distance <= get_settings().iris_hamming_threshold:
                session.iris_status, detail = "passed", "Iris matched."
            else:
                detail = "Iris did not meet the verification threshold."
    session.overall_status = resolve_multimodal_status(
        session.face_status, session.liveness_status, session.iris_status, session.assistance_pathway,
    )
    db.commit()
    return {
        "passed": session.iris_status == "passed",
        "status": session.iris_status,
        "detail": detail,
        "session": _serialize_session(session, citizen),
    }

