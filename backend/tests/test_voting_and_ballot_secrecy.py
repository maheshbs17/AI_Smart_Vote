# ruff: noqa: B008
from datetime import UTC, datetime, timedelta

from app.core.permissions import UserRole
from app.core.security import rate_limiter
from app.db import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models import (
    Base,
    Candidate,
    CitizenProfile,
    Election,
    ElectionEligibility,
    SecretBallot,
    User,
    VerificationSession,
)
from fastapi import Depends, Request
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool


def setup_voting_fixture():
    rate_limiter.reset()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        with SessionLocal() as session:
            yield session

    def override_get_current_user(request: Request, db=Depends(override_get_db)):
        user = db.get(User, request.headers.get("X-Test-User", ""))
        assert user is not None
        return user

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with SessionLocal() as db:
        auth_user = User(
            email="authority@example.com",
            role=UserRole.ELECTION_AUTHORITY.value,
        )
        auditor_user = User(
            email="auditor@example.com",
            role=UserRole.AUDITOR.value,
        )
        citizen_user = User(
            email="voter@example.com",
            role=UserRole.CITIZEN.value,
        )
        db.add_all([auth_user, auditor_user, citizen_user])
        db.flush()

        citizen = CitizenProfile(
            user_id=citizen_user.id,
            full_name="Synthetic Voter",
            date_of_birth="1990-01-01",
            voter_id="SYNTH-V-1",
            address="1 Test St",
            state="Karnataka",
            district="Bengaluru",
            constituency="Ward 1",
            electoral_roll_status="verified",
        )
        db.add(citizen)
        db.flush()

        now = datetime.now(UTC)
        election = Election(
            title="Synthetic Municipal Election",
            scope="municipal",
            constituency="Ward 1",
            description="Test",
            instructions="Pick one",
            status="open",
            nota_enabled=True,
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(hours=2),
        )
        db.add(election)
        db.flush()

        cand = Candidate(
            election_id=election.id,
            name="Candidate Alpha",
            party_or_affiliation="Civic Party",
            bio="Test bio",
            nomination_status="approved",
            ballot_order=1,
        )
        db.add(cand)
        db.flush()

        db.add(
            ElectionEligibility(
                election_id=election.id,
                citizen_id=citizen.id,
                is_eligible=True,
                has_voted=False,
            ),
        )
        v_sess = VerificationSession(
            user_id=citizen_user.id,
            election_id=election.id,
            expires_at=now + timedelta(minutes=10),
            face_status="passed",
            liveness_status="passed",
            iris_status="passed",
            overall_status="verified",
            challenge_type="blink",
            challenge_instruction="Blink twice",
            challenge_expires_at=now + timedelta(seconds=45),
        )
        db.add(v_sess)
        db.commit()
        ids = {
            "election_id": election.id,
            "candidate_id": cand.id,
            "session_id": v_sess.id,
            "authority_id": auth_user.id,
            "auditor_id": auditor_user.id,
            "citizen_id": citizen_user.id,
        }

    return TestClient(app), SessionLocal, ids


def test_atomic_ballot_duplicate_prevention_and_published_results():
    client, SessionLocal, ids = setup_voting_fixture()
    try:
        # Unpublished results must return 403
        res_unpub = client.get(f"/api/v1/elections/{ids['election_id']}/results")
        assert res_unpub.status_code == 403

        vote_res = client.post(
            f"/api/v1/elections/{ids['election_id']}/ballots",
            json={
                "candidateId": ids["candidate_id"],
                "verificationSessionId": ids["session_id"],
            },
            headers={"X-Test-User": ids["citizen_id"]},
        )
        assert vote_res.status_code == 201
        receipt = vote_res.json()
        assert receipt["status"] == "recorded"
        assert "candidateId" not in receipt

        # Duplicate ballot with same session must be rejected (409)
        dup_res = client.post(
            f"/api/v1/elections/{ids['election_id']}/ballots",
            json={
                "candidateId": ids["candidate_id"],
                "verificationSessionId": ids["session_id"],
            },
            headers={"X-Test-User": ids["citizen_id"]},
        )
        assert dup_res.status_code == 409

        # Verify SecretBallot has no voter_id column and 1 ballot exists
        with SessionLocal() as db:
            ballots = db.scalars(select(SecretBallot)).all()
            assert len(ballots) == 1
            assert not hasattr(ballots[0], "user_id")

        close_res = client.post(
            f"/api/v1/admin/elections/{ids['election_id']}/close",
            headers={"X-Test-User": ids["authority_id"]},
        )
        assert close_res.status_code == 200
        pub_res = client.post(
            f"/api/v1/admin/elections/{ids['election_id']}/publish-results",
            headers={"X-Test-User": ids["authority_id"]},
        )
        assert pub_res.status_code == 200

        # Published results now accessible
        res_pub = client.get(f"/api/v1/elections/{ids['election_id']}/results")
        assert res_pub.status_code == 200
        assert res_pub.json()["totalValidVotes"] == 1

        # Auditor integrity parity check
        integ = client.get(
            "/api/v1/auditor/integrity",
            headers={"X-Test-User": ids["auditor_id"]},
        )
        assert integ.status_code == 200
        assert integ.json()["ballotEligibilityParity"] is True
        assert integ.json()["totalBallots"] == 1
    finally:
        app.dependency_overrides.clear()
