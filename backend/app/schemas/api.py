from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    display_name: str
    role: str


class ElectionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    opens_at: datetime
    closes_at: datetime

    @model_validator(mode="after")
    def validate_window(self):
        if self.opens_at.tzinfo is None or self.closes_at.tzinfo is None:
            raise ValueError("Election times must include a timezone")
        if self.closes_at <= self.opens_at:
            raise ValueError("Election close time must be after its open time")
        self.name = self.name.strip()
        if not self.name:
            raise ValueError("Election name cannot be blank")
        return self


class ElectionPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    opens_at: datetime | None = None
    closes_at: datetime | None = None

    @model_validator(mode="after")
    def validate_window(self):
        if self.opens_at and self.opens_at.tzinfo is None:
            raise ValueError("Election times must include a timezone")
        if self.closes_at and self.closes_at.tzinfo is None:
            raise ValueError("Election times must include a timezone")
        if self.opens_at and self.closes_at and self.closes_at <= self.opens_at:
            raise ValueError("Election close time must be after its open time")
        return self


class ElectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    status: str
    opens_at: datetime
    closes_at: datetime


class ElectionDetail(ElectionResponse):
    candidates: list["CandidateResponse"]


class CandidateCreate(BaseModel):
    display_name: str = Field(min_length=1, max_length=120)
    affiliation: str | None = Field(default=None, max_length=120)
    ballot_order: int = Field(ge=1, le=1000)

    @field_validator("display_name")
    @classmethod
    def clean_display_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Candidate name cannot be blank")
        return value


class CandidateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    election_id: UUID
    display_name: str
    affiliation: str | None
    ballot_order: int


class EligibilityRequest(BaseModel):
    user_id: UUID
    eligible: bool = True


class TransitionRequest(BaseModel):
    target_status: Literal[
        "under_review", "approved", "scheduled", "open", "closed", "counting",
        "results_authorized", "published", "archived",
    ]


class ConsentRequest(BaseModel):
    policy_version: str = Field(min_length=1, max_length=64)
    accepted: bool


class BallotRequest(BaseModel):
    candidate_id: UUID
    verification_session_id: UUID
    confirmed: bool


class BallotResponse(BaseModel):
    receipt: str
    message: str = "Ballot recorded"


class ResultItem(BaseModel):
    candidate_id: UUID
    candidate_name: str
    votes: int
