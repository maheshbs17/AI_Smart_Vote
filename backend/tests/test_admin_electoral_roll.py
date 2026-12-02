from uuid import uuid4

from app.db import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models import User
from app.models.citizen import CitizenProfile
from app.models.election import ElectionEligibility
from app.models.governance import AuditEvent
from app.services.audit_service import mask_actor_id
from sqlalchemy import select
from test_auth_and_rbac import make_test_client


def test_authority_can_add_roll_entry_and_verify_only_matching_citizens():
    client, sessions = make_test_client()
    authority = User(id=str(uuid4()), role="election_authority", is_active=True)
    citizen = User(id=str(uuid4()), role="citizen", is_active=True)
    with sessions() as db:
        db.add_all([User(id=authority.id, role=authority.role), User(id=citizen.id, role=citizen.role)])
        db.add(CitizenProfile(user_id=citizen.id, voter_id="ABC1234567", full_name="Sample Citizen", date_of_birth="1995-01-02"))
        db.commit()
    entry = {"fullName": "sample  citizen", "voterId": "abc1234567", "dateOfBirth": "1995-01-02"}
    verify = f"/api/v1/admin/voters/{citizen.id}"
    create = "/api/v1/admin/electoral-roll"
    status = {"electoralRollStatus": "verified"}
    app.dependency_overrides[get_current_user] = lambda: citizen
    try:
        assert client.post(create, json=entry).status_code == 403
        assert client.patch(verify, json=status).status_code == 403
        app.dependency_overrides[get_current_user] = lambda: authority
        assert client.patch(verify, json=status).json()["code"] == "MOCK_ROLL_MATCH_REQUIRED"
        assert client.post(create, json={**entry, "dateOfBirth": "2999-01-01"}).status_code == 422
        assert client.post(create, json=entry).status_code == 201
        assert client.post(create, json=entry).status_code == 409
        assert client.patch(f"/api/v1/admin/voters/{authority.id}", json={"isActive": False}).status_code == 404
        response = client.patch(verify, json=status)
        assert response.status_code == 200
        assert response.json()["electoralRollStatus"] == "verified"
        with sessions() as db:
            assert db.scalar(select(ElectionEligibility)) is None
            audit = db.scalar(select(AuditEvent).where(AuditEvent.action == "ELECTORAL_ROLL_VERIFIED"))
            assert audit is not None and audit.actor_id_masked == mask_actor_id(authority.id)
    finally:
        app.dependency_overrides.pop(get_db)
        app.dependency_overrides.pop(get_current_user)
