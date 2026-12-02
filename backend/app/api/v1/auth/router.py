# ruff: noqa: B008

from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.dependencies.auth import (
    get_current_user,
    get_supabase_access_token,
    get_supabase_claims,
)
from app.models.auth import User
from app.models.biometrics import BiometricConsentRecord, BiometricTemplate
from app.models.citizen import CitizenProfile
from app.schemas.common import ConfirmEmailRequest, RegisterRequest
from app.services.audit_service import record_audit_event
from app.services.location_service import save_citizen_address
from app.services.supabase_email_verification import verify_supabase_email_ownership
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

router = APIRouter(prefix="/auth", tags=["auth"])


def serialize_user_profile(db: Session, user: User) -> dict:
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    consent = db.scalar(
        select(BiometricConsentRecord)
        .where(BiometricConsentRecord.user_id == user.id)
        .order_by(BiometricConsentRecord.created_at.desc())
        .limit(1),
    )
    templates = db.scalars(
        select(BiometricTemplate).where(
            BiometricTemplate.user_id == user.id,
            BiometricTemplate.is_active.is_(True),
        ),
    ).all()
    modalities = {template.modality for template in templates}

    return {
        "id": user.id,
        "email": user.email,
        "mobile": citizen.mobile if citizen else None,
        "contactEmail": citizen.contact_email if citizen else None,
        "fullName": citizen.full_name if citizen else (user.email or "Citizen").split("@")[0],
        "dateOfBirth": citizen.date_of_birth if citizen else None,
        "voterId": citizen.voter_id if citizen else None,
        "legacyEpicReviewRequested": (
            citizen.legacy_epic_review_requested if citizen else False
        ),
        "epicReviewStatus": citizen.epic_review_status if citizen else None,
        "state": citizen.state if citizen else None,
        "district": citizen.district if citizen else None,
        "constituency": citizen.constituency if citizen else None,
        "pollingStation": citizen.polling_station if citizen else None,
        "electoralRollStatus": citizen.electoral_roll_status if citizen else None,
        "role": user.role,
        "isActive": user.is_active,
        "consentGranted": bool(consent and consent.accepted and consent.withdrawn_at is None),
        "consentPolicyVersion": consent.policy_version if consent else None,
        "consentTimestamp": consent.created_at.isoformat() if consent else None,
        "faceEnrolled": "face" in modalities,
        "irisEnrolled": "iris" in modalities,
        "createdAt": user.created_at.isoformat(),
    }


@router.post("/register", status_code=201)
def register_citizen(
    payload: RegisterRequest,
    claims: dict = Depends(get_supabase_claims),
    access_token: str = Depends(get_supabase_access_token),
    db: Session = Depends(get_db),
) -> dict:
    if not payload.privacyAccepted:
        raise AppError(400, "PRIVACY_ACKNOWLEDGMENT_REQUIRED", "Accept the Privacy Policy to continue.")

    verify_supabase_email_ownership(access_token, payload.email)

    user_id = claims["sub"]
    if db.get(User, user_id) is not None:
        raise AppError(
            409,
            "REGISTRATION_CONFLICT",
            "These details could not be registered. Review the information or contact authorized support.",
        )
    if db.scalar(
        select(CitizenProfile.id).where(CitizenProfile.voter_id == payload.voterId),
    ) is not None:
        raise AppError(
            409,
            "REGISTRATION_CONFLICT",
            "These details could not be registered. Review the information or contact authorized support.",
        )
    if payload.mobile is not None and db.scalar(
        select(CitizenProfile.id).where(CitizenProfile.mobile == payload.mobile),
    ) is not None:
        raise AppError(
            409,
            "REGISTRATION_CONFLICT",
            "These details could not be registered. Review the information or contact authorized support.",
        )

    user = User(
        id=user_id,
        email=payload.email,
        role=UserRole.CITIZEN.value,
        is_active=True,
    )
    try:
        db.add(user)
        db.flush()

        citizen = CitizenProfile(
            user_id=user.id,
            full_name=payload.fullName,
            date_of_birth=payload.dateOfBirth,
            voter_id=payload.voterId,
            mobile=payload.mobile,
            contact_email=payload.email,
            contact_verified=True,
            legacy_epic_review_requested=payload.legacyEpicReviewRequested,
            epic_review_status=(
                "pending_authorized_review"
                if payload.legacyEpicReviewRequested
                else "not_required"
            ),
            electoral_roll_status="pending_verification",
        )
        db.add(citizen)
        if payload.address is not None:
            save_citizen_address(db, user.id, payload.address)
        record_audit_event(
            db,
            actor_role=UserRole.CITIZEN.value,
            actor_id=user.id,
            action="CITIZEN_REGISTERED",
            resource_type="citizen",
            resource_id=citizen.id,
            detail="Citizen account registered with pending electoral roll verification.",
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            409,
            "REGISTRATION_CONFLICT",
            "These details could not be registered. Review the information or contact authorized support.",
        ) from exc
    return {
        "user": serialize_user_profile(db, user),
        "message": "Application profile created. Electoral roll verification is pending.",
    }


@router.post("/confirm-email")
def confirm_citizen_email(
    payload: ConfirmEmailRequest,
    access_token: str = Depends(get_supabase_access_token),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    verify_supabase_email_ownership(access_token, payload.email)
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    if citizen is None:
        raise AppError(
            403,
            "PROFILE_NOT_PROVISIONED",
            "An authorized application profile is required.",
        )

    user.email = payload.email
    citizen.contact_email = payload.email
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            409,
            "EMAIL_CONFIRMATION_CONFLICT",
            "The confirmed email could not be linked to this profile.",
        ) from exc
    return {"user": serialize_user_profile(db, user)}


@router.get("/me")
def get_me(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return serialize_user_profile(db, user)
