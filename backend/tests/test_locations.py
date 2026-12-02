import asyncio
from types import SimpleNamespace
from uuid import uuid4

import pytest
from app.api.v1.locations import router as locations_router
from app.api.v1.locations.router import (
    ReverseGeocodeRequest,
    _cache_geocoder_address,
    _get_cached_geocoder_address,
    reverse_geocode,
)
from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models import Base, User
from app.models.locations import CitizenAddress, District, State
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool


def _client_and_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        with test_session() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app), test_session


def _address_payload(**overrides):
    return {
        "countryCode": "IN",
        "stateName": "Test State",
        "districtName": "Test District",
        "settlementType": "city",
        "settlementName": "Synthetic City",
        "areaType": "urban",
        "pinCode": "560001",
        "houseNumber": "10",
        "street": "Test Street",
        "fullAddress": "10 Test Street, Synthetic City",
        "locationMethod": "manual",
        **overrides,
    }


def test_location_directory_filters_districts_under_selected_state():
    client, test_session = _client_and_session()
    with test_session() as db:
        state = State(source_code="LGD-1", name="Synthetic State", country_code="IN")
        other_state = State(source_code="LGD-2", name="Other State", country_code="IN")
        db.add_all([state, other_state])
        db.flush()
        db.add_all(
            [
                District(source_code="D-1", name="North District", state_id=state.id),
                District(source_code="D-2", name="South District", state_id=state.id),
                District(source_code="D-3", name="Remote District", state_id=other_state.id),
            ],
        )
        db.commit()
        state_id = state.id

    try:
        state_response = client.get("/api/v1/locations/states")
        districts_response = client.get(
            "/api/v1/locations/districts",
            params={"state_id": state_id},
        )
        assert state_response.status_code == 200
        assert {row["name"] for row in state_response.json()} == {
            "Synthetic State",
            "Other State",
        }
        assert districts_response.status_code == 200
        assert {row["name"] for row in districts_response.json()} == {
            "North District",
            "South District",
        }
    finally:
        app.dependency_overrides.clear()


def test_reverse_geocode_requires_sharing_consent_without_sending_coordinates():
    payload = ReverseGeocodeRequest.model_construct(shareWithConfiguredProvider=False)
    with pytest.raises(AppError) as error:
        asyncio.run(reverse_geocode(payload))
    assert error.value.code == "LOCATION_SHARING_NOT_CONFIRMED"


def test_reverse_geocode_fails_closed_when_no_approved_provider_is_configured(monkeypatch):
    monkeypatch.setattr(
        locations_router,
        "get_settings",
        lambda: SimpleNamespace(
            location_provider="disabled",
            location_provider_approved=False,
            geoapify_api_key="",
            nominatim_reverse_url="",
        ),
    )
    payload = ReverseGeocodeRequest.model_construct(shareWithConfiguredProvider=True)
    with pytest.raises(AppError) as error:
        asyncio.run(reverse_geocode(payload))
    assert error.value.code == "GEOCODER_NOT_CONFIGURED"


def test_reverse_geocode_rejects_public_nominatim_endpoint(monkeypatch):
    monkeypatch.setattr(
        locations_router,
        "get_settings",
        lambda: SimpleNamespace(
            location_provider="nominatim",
            location_provider_approved=True,
            geoapify_api_key="",
            nominatim_reverse_url="https://nominatim.openstreetmap.org/reverse",
        ),
    )
    payload = ReverseGeocodeRequest.model_construct(shareWithConfiguredProvider=True)
    with pytest.raises(AppError) as error:
        asyncio.run(reverse_geocode(payload))
    assert error.value.code == "GEOCODER_NOT_CONFIGURED"


def test_geoapify_requires_server_key_and_provider_approval(monkeypatch):
    monkeypatch.setattr(
        locations_router,
        "get_settings",
        lambda: SimpleNamespace(
            location_provider="geoapify",
            location_provider_approved=True,
            geoapify_api_key="",
            nominatim_reverse_url="",
        ),
    )
    payload = ReverseGeocodeRequest.model_construct(shareWithConfiguredProvider=True)
    with pytest.raises(AppError) as error:
        asyncio.run(reverse_geocode(payload))
    assert error.value.code == "GEOCODER_NOT_CONFIGURED"


def test_provider_info_exposes_approved_provider_name_not_credentials(monkeypatch):
    monkeypatch.setattr(
        locations_router,
        "get_settings",
        lambda: SimpleNamespace(
            location_provider="geoapify",
            location_provider_approved=True,
            geoapify_api_key="test-key-never-returned",
            nominatim_reverse_url="",
        ),
    )

    info = locations_router.get_location_provider_info()

    assert info == {
        "configured": True,
        "providerName": "Geoapify",
        "privacyUrl": "https://www.geoapify.com/privacy-policy/",
        "mapPreviewAvailable": True,
    }
    assert "test-key-never-returned" not in repr(info)


def test_map_preview_fails_closed_without_approved_geoapify(monkeypatch):
    monkeypatch.setattr(
        locations_router,
        "get_settings",
        lambda: SimpleNamespace(
            location_provider="disabled",
            location_provider_approved=False,
            geoapify_api_key="",
            nominatim_reverse_url="",
        ),
    )
    payload = ReverseGeocodeRequest.model_construct(shareWithConfiguredProvider=True)
    with pytest.raises(AppError) as error:
        asyncio.run(locations_router.location_map_preview(payload))
    assert error.value.code == "MAP_PROVIDER_NOT_CONFIGURED"


def test_geocoder_cache_expires_and_returns_a_copy(monkeypatch):
    now = [100.0]
    monkeypatch.setattr(locations_router.time, "monotonic", lambda: now[0])
    locations_router._GEOCODER_CACHE.clear()

    _cache_geocoder_address("synthetic-cache-key", {"state": "Synthetic State"})
    cached = _get_cached_geocoder_address("synthetic-cache-key")
    assert cached == {"state": "Synthetic State"}
    assert cached is not None
    cached["state"] = "Changed locally"
    assert _get_cached_geocoder_address("synthetic-cache-key") == {
        "state": "Synthetic State",
    }

    now[0] += 301
    assert _get_cached_geocoder_address("synthetic-cache-key") is None


def test_reverse_geocode_rejects_missing_or_malformed_coordinates():
    client, _ = _client_and_session()
    response = client.post(
        "/api/v1/locations/reverse-geocode",
        json={
            "latitude": "not-provided",
            "longitude": "not-provided",
            "accuracyMeters": "unknown",
            "shareWithConfiguredProvider": True,
        },
    )
    try:
        assert response.status_code == 422
    finally:
        app.dependency_overrides.clear()


def test_citizen_address_requires_auth_and_rejects_invalid_hierarchy():
    client, test_session = _client_and_session()
    unauthorized = client.post(
        "/api/v1/citizens/address",
        json=_address_payload(),
    )
    assert unauthorized.status_code == 401

    user = User(
        id=str(uuid4()),
        email=None,
        role=UserRole.CITIZEN.value,
        is_active=True,
    )
    with test_session() as db:
        state = State(source_code="LGD-1", name="Synthetic State")
        other_state = State(source_code="LGD-2", name="Other State")
        db.add_all([state, other_state])
        db.flush()
        district = District(source_code="D-1", name="Synthetic District", state_id=other_state.id)
        db.add_all([user, district])
        db.commit()
        address = _address_payload(
            stateId=state.id,
            districtId=district.id,
            stateName=state.name,
            districtName=district.name,
        )
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        invalid = client.post("/api/v1/citizens/address", json=address)
        assert invalid.status_code == 422
        assert invalid.json()["code"] == "INVALID_LOCATION_HIERARCHY"
    finally:
        app.dependency_overrides.clear()


def test_authenticated_citizen_can_store_only_their_address_without_gps_coordinates():
    client, test_session = _client_and_session()
    user = User(
        id=str(uuid4()),
        email=None,
        role=UserRole.CITIZEN.value,
        is_active=True,
    )
    with test_session() as db:
        db.add(user)
        db.commit()
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        response = client.post(
            "/api/v1/citizens/address",
            json=_address_payload(),
        )
        assert response.status_code == 200
        assert response.json() == {"saved": True, "locationMethod": "manual"}
        with test_session() as db:
            address = db.query(CitizenAddress).filter_by(user_id=user.id).one()
            assert address.full_address == "10 Test Street, Synthetic City"
            assert address.pin_code == "560001"
            assert not hasattr(address, "latitude")
            assert not hasattr(address, "longitude")

        cross_account = client.post(
            "/api/v1/citizens/address",
            json=_address_payload(userId=str(uuid4())),
        )
        assert cross_account.status_code == 422
    finally:
        app.dependency_overrides.clear()
