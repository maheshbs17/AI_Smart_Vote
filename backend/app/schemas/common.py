import re
from datetime import date

import phonenumbers
from email_validator import EmailNotValidError, validate_email
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationInfo,
    field_validator,
    model_validator,
)


class CitizenAddressRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    countryCode: str = Field(default="IN", pattern="^IN$")
    stateId: str | None = None
    districtId: str | None = None
    subDistrictId: str | None = None
    cityId: str | None = None
    villageId: str | None = None
    localityId: str | None = None
    wardId: str | None = None
    gramPanchayatId: str | None = None
    postalCodeId: str | None = None
    stateName: str = Field(min_length=1, max_length=120)
    districtName: str = Field(min_length=1, max_length=120)
    subDistrictName: str | None = Field(default=None, max_length=120)
    settlementType: str = Field(pattern="^(city|village)$")
    settlementName: str = Field(min_length=1, max_length=150)
    localityName: str | None = Field(default=None, max_length=150)
    wardName: str | None = Field(default=None, max_length=150)
    gramPanchayatName: str | None = Field(default=None, max_length=150)
    localGovernmentName: str | None = Field(default=None, max_length=150)
    areaType: str = Field(pattern="^(urban|rural)$")
    pinCode: str = Field(pattern=r"^\d{6}$")
    houseNumber: str | None = Field(default=None, max_length=80)
    street: str | None = Field(default=None, max_length=200)
    fullAddress: str = Field(min_length=5, max_length=500)
    locationMethod: str = Field(default="manual", pattern="^(manual|gps)$")

    @field_validator(
        "stateName",
        "districtName",
        "subDistrictName",
        "settlementName",
        "localityName",
        "wardName",
        "gramPanchayatName",
        "localGovernmentName",
        "houseNumber",
        "street",
        "fullAddress",
    )
    @classmethod
    def trim_location_text(cls, value: str | None, info: ValidationInfo) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        if not normalized and info.field_name in {
            "stateName",
            "districtName",
            "settlementName",
            "fullAddress",
        }:
            raise ValueError("This location field cannot be blank.")
        return normalized or None


class ConfirmEmailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=255)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        try:
            return validate_email(
                value.strip(),
                check_deliverability=False,
            ).normalized.lower()
        except EmailNotValidError as exc:
            raise ValueError("Enter a valid email address.") from exc


class CitizenIdentityRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    fullName: str = Field(min_length=2, max_length=150)
    dateOfBirth: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    voterId: str = Field(min_length=3, max_length=64)

    @field_validator("fullName")
    @classmethod
    def normalize_full_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Full name must contain at least two characters.")
        return normalized

    @field_validator("dateOfBirth")
    @classmethod
    def validate_date_of_birth(cls, value: str) -> str:
        try:
            parsed_date = date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("Date of birth must be a valid calendar date.") from exc
        if parsed_date >= date.today():
            raise ValueError("Date of birth must be in the past.")
        return value

    @field_validator("voterId")
    @classmethod
    def normalize_voter_id(cls, value: str) -> str:
        return value.strip().upper()


class ElectoralRollEntryRequest(CitizenIdentityRequest):
    @model_validator(mode="after")
    def validate_voter_id(self) -> "ElectoralRollEntryRequest":
        if not re.fullmatch(r"[A-Z0-9/-]{3,64}", self.voterId):
            raise ValueError("Enter a valid modern or legacy voter ID.")
        return self


class RegisterRequest(ConfirmEmailRequest, CitizenIdentityRequest):
    mobile: str | None = Field(default=None, max_length=32)
    legacyEpicReviewRequested: bool = False
    privacyAccepted: bool
    address: CitizenAddressRequest | None = None

    @field_validator("mobile")
    @classmethod
    def validate_indian_mobile(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        try:
            parsed = phonenumbers.parse(value, "IN")
        except phonenumbers.NumberParseException as exc:
            raise ValueError("Enter a valid Indian mobile number.") from exc
        if (
            parsed.country_code != 91
            or not phonenumbers.is_valid_number_for_region(parsed, "IN")
            or phonenumbers.number_type(parsed) != phonenumbers.PhoneNumberType.MOBILE
        ):
            raise ValueError("Enter a valid Indian mobile number.")
        return phonenumbers.format_number(
            parsed,
            phonenumbers.PhoneNumberFormat.E164,
        )

    @model_validator(mode="after")
    def validate_epic_format(self) -> "RegisterRequest":
        if re.fullmatch(r"[A-Z]{3}[0-9]{7}", self.voterId):
            return self
        if self.legacyEpicReviewRequested and re.fullmatch(r"[A-Z0-9/-]{3,64}", self.voterId):
            return self
        raise ValueError(
            "EPIC must use the modern format or be submitted for authorized legacy review.",
        )


class ConsentRequest(BaseModel):
    accepted: bool
    policyVersion: str = Field(min_length=1, max_length=40)


class BiometricEnrollmentRequest(BaseModel):
    modality: str = Field(pattern="^(face|iris)$")
    imageBase64: str = Field(min_length=16)


class VerificationStartRequest(BaseModel):
    electionId: str = Field(min_length=1, max_length=64)


class BiometricSampleRequest(BaseModel):
    imageBase64: str = Field(min_length=16)


class LivenessSampleRequest(BaseModel):
    framesBase64: list[str] = Field(min_length=1, max_length=30)


class CastBallotRequest(BaseModel):
    candidateId: str = Field(min_length=1, max_length=64)
    verificationSessionId: str = Field(min_length=1, max_length=64)


class CreateElectionRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    scope: str = Field(default="municipal", pattern="^(national|state|municipal|local)$")
    constituency: str | None = None
    description: str = Field(min_length=3)
    instructions: str = Field(min_length=3)
    startsAt: str
    endsAt: str
    notaEnabled: bool = True


class CreateCandidateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    partyOrAffiliation: str = Field(min_length=2, max_length=150)
    bio: str = Field(min_length=3)
    constituencyName: str | None = None
    isIndependent: bool = False


class UpdateVoterRequest(BaseModel):
    isActive: bool | None = None
    electoralRollStatus: str | None = Field(
        default=None,
        pattern="^(verified|pending_verification|not_found|suspended)$",
    )
    pollingStation: str | None = None
    constituency: str | None = None


class IncidentUpdateRequest(BaseModel):
    status: str = Field(pattern="^(open|investigating|resolved|dismissed)$")


class AssistanceRecordRequest(BaseModel):
    voterId: str = Field(min_length=1, max_length=64)
    reason: str = Field(min_length=3, max_length=255)
    pathway: str = Field(min_length=3, max_length=150)


class ReportIncidentRequest(BaseModel):
    summary: str = Field(min_length=5, max_length=500)
    severity: str = Field(default="medium", pattern="^(low|medium|high|critical)$")


class NominationSubmitRequest(BaseModel):
    electionId: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=2, max_length=150)
    partyOrAffiliation: str = Field(min_length=2, max_length=150)
    constituencyName: str = Field(min_length=2, max_length=150)
    bio: str = Field(min_length=3)
