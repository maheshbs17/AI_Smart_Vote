"""Synthetic development seed script (never run in production)."""

import os
from datetime import UTC, datetime, timedelta
from uuid import UUID

from app.core.permissions import UserRole
from app.db_session import SessionLocal
from app.models import (
    Candidate,
    CitizenProfile,
    Constituency,
    Election,
    ElectionEligibility,
    User,
)


def seed() -> None:
    if SessionLocal is None:
        raise RuntimeError("Set DATABASE_URL to a migrated Supabase PostgreSQL database.")
    identities = {
        "authority": os.environ.get("SYNTHETIC_AUTHORITY_USER_ID", ""),
        "auditor": os.environ.get("SYNTHETIC_AUDITOR_USER_ID", ""),
        "citizen": os.environ.get("SYNTHETIC_CITIZEN_USER_ID", ""),
    }
    if not all(identities.values()):
        raise RuntimeError(
            "Create synthetic Supabase Auth users first and set "
            "SYNTHETIC_AUTHORITY_USER_ID, SYNTHETIC_AUDITOR_USER_ID, and "
            "SYNTHETIC_CITIZEN_USER_ID to their UUIDs."
        )

    with SessionLocal() as db:
        if db.query(User).count() > 0:
            print("Database already seeded.")
            return

        authority = User(
            id=str(UUID(identities["authority"])),
            email="authority@example.test",
            role=UserRole.ELECTION_AUTHORITY.value,
        )
        auditor = User(
            id=str(UUID(identities["auditor"])),
            email="auditor@example.test",
            role=UserRole.AUDITOR.value,
        )
        citizen_user = User(
            id=str(UUID(identities["citizen"])),
            email="citizen@example.test",
            role=UserRole.CITIZEN.value,
        )
        db.add_all([authority, auditor, citizen_user])
        db.flush()

        const = Constituency(
            code="CONST-001",
            name="Central Metro Ward 1",
            state="Karnataka",
            district="Bengaluru Urban",
            scope="municipal",
        )
        db.add(const)
        db.flush()

        citizen = CitizenProfile(
            user_id=citizen_user.id,
            full_name="Synthetic Citizen One",
            date_of_birth="1995-04-12",
            voter_id="SYNTH-VOTER-0001",
            address="100 Synthetic Way",
            state="Karnataka",
            district="Bengaluru Urban",
            constituency=const.name,
            constituency_id=const.id,
            electoral_roll_status="verified",
        )
        db.add(citizen)
        db.flush()

        now = datetime.now(UTC)
        election = Election(
            title="Synthetic Municipal Council Election 2026",
            scope="municipal",
            constituency=const.name,
            constituency_id=const.id,
            description="Isolated synthetic test election.",
            instructions="Select one candidate or NOTA.",
            status="open",
            nota_enabled=True,
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(days=2),
            created_by_id=authority.id,
        )
        db.add(election)
        db.flush()

        db.add_all(
            [
                Candidate(
                    election_id=election.id,
                    name="Synthetic Candidate A",
                    party_or_affiliation="Civic Alliance",
                    constituency_name=const.name,
                    bio="Synthetic candidate profile A.",
                    nomination_status="approved",
                    ballot_order=1,
                ),
                Candidate(
                    election_id=election.id,
                    name="Synthetic Candidate B",
                    party_or_affiliation="Independent",
                    is_independent=True,
                    constituency_name=const.name,
                    bio="Synthetic candidate profile B.",
                    nomination_status="approved",
                    ballot_order=2,
                ),
                ElectionEligibility(
                    election_id=election.id,
                    citizen_id=citizen.id,
                    is_eligible=True,
                    has_voted=False,
                ),
            ],
        )
        db.commit()
        print("Synthetic development data seeded.")


if __name__ == "__main__":
    seed()
