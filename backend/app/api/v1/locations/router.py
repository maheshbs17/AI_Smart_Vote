# ruff: noqa: B008

import hashlib
import hmac
import secrets
import time
from collections import OrderedDict
from threading import Lock
from urllib.parse import urlparse

import httpx
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.core.security import rate_limiter
from app.db import get_db
from app.dependencies.auth import require_roles
from app.models.auth import User
from app.models.citizen import CitizenProfile
from app.models.jurisdiction import PollingStation
from app.models.locations import (
    City,
    District,
    GramPanchayat,
    Locality,
    PostalCode,
    State,
    SubDistrict,
    Village,
    Ward,
)
from app.schemas.common import CitizenAddressRequest
from app.services.location_service import save_citizen_address
from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

router = APIRouter(tags=["locations"])
_CITIZEN_ROLES = (UserRole.CITIZEN, UserRole.VOTER)
_GEOCODER_CACHE_TTL = 300
_GEOCODER_CACHE_LIMIT = 256
_GEOCODER_CACHE_SECRET = secrets.token_bytes(32)
_GEOCODER_CACHE: OrderedDict[str, tuple[float, dict[str, object]]] = OrderedDict()
_GEOCODER_CACHE_LOCK = Lock()
_GEOAPIFY_REVERSE_URL = "https://api.geoapify.com/v1/geocode/reverse"
_GEOAPIFY_STATIC_MAP_URL = "https://maps.geoapify.com/v1/staticmap"
_GEOAPIFY_PRIVACY_URL = "https://www.geoapify.com/privacy-policy/"


def _geocoder_cache_key(latitude: float, longitude: float) -> str:
    rounded_coordinates = f"{latitude:.6f},{longitude:.6f}".encode()
    return hmac.new(
        _GEOCODER_CACHE_SECRET,
        rounded_coordinates,
        hashlib.sha256,
    ).hexdigest()


def _get_cached_geocoder_address(key: str) -> dict[str, object] | None:
    with _GEOCODER_CACHE_LOCK:
        cached = _GEOCODER_CACHE.get(key)
        if cached is None:
            return None
        expires_at, address = cached
        if expires_at <= time.monotonic():
            del _GEOCODER_CACHE[key]
            return None
        _GEOCODER_CACHE.move_to_end(key)
        return address.copy()


def _cache_geocoder_address(key: str, address: dict[str, object]) -> None:
    with _GEOCODER_CACHE_LOCK:
        _GEOCODER_CACHE[key] = (time.monotonic() + _GEOCODER_CACHE_TTL, address.copy())
        _GEOCODER_CACHE.move_to_end(key)
        while len(_GEOCODER_CACHE) > _GEOCODER_CACHE_LIMIT:
            _GEOCODER_CACHE.popitem(last=False)


def _configured_location_provider(settings) -> str | None:
    if not settings.location_provider_approved:
        return None

    provider = settings.location_provider.strip().lower()
    if provider == "geoapify" and settings.geoapify_api_key.strip():
        return provider
    if provider == "nominatim":
        parsed_url = urlparse(settings.nominatim_reverse_url.strip())
        if (
            parsed_url.scheme == "https"
            and parsed_url.hostname is not None
            and parsed_url.hostname != "nominatim.openstreetmap.org"
            and not parsed_url.hostname.endswith(".nominatim.openstreetmap.org")
        ):
            return provider
    return None


def _normalize_geocoder_address(provider: str, result: object) -> dict[str, object] | None:
    if provider == "geoapify":
        results = result.get("results") if isinstance(result, dict) else None
        if not isinstance(results, list) or not results or not isinstance(results[0], dict):
            return None
        properties = results[0].get("properties")
        if not isinstance(properties, dict):
            return None
        return {
            "country_code": properties.get("country_code"),
            "state": properties.get("state"),
            "state_district": properties.get("county") or properties.get("district"),
            "district": properties.get("district"),
            "county": properties.get("county"),
            "city": properties.get("city"),
            "town": properties.get("town"),
            "municipality": properties.get("municipality"),
            "village": properties.get("village"),
            "hamlet": properties.get("hamlet"),
            "subdistrict": properties.get("subdistrict"),
            "suburb": properties.get("suburb"),
            "neighbourhood": properties.get("neighbourhood"),
            "quarter": properties.get("quarter"),
            "postcode": properties.get("postcode"),
        }

    address = result.get("address") if isinstance(result, dict) else None
    return address if isinstance(address, dict) else None


class ReverseGeocodeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(ge=6.0, le=38.0)
    longitude: float = Field(ge=68.0, le=98.0)
    accuracyMeters: float = Field(gt=0, le=100_000)
    shareWithConfiguredProvider: bool


def _location_rows(
    db: Session,
    model,
    parent_column=None,
    parent_id: str | None = None,
    search: str | None = None,
):
    statement = select(model.id, model.name, model.source_code)
    if parent_column is not None:
        if not parent_id:
            return []
        statement = statement.where(parent_column == parent_id)
    if search:
        statement = statement.where(model.name.ilike(f"%{search.strip()}%"))
    statement = statement.order_by(model.name).limit(500)
    return [
        {"id": row.id, "name": row.name, "code": row.source_code}
        for row in db.execute(statement)
    ]


@router.get("/locations/states")
def get_states(
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, State, search=search)


@router.get("/locations/provider-info")
def get_location_provider_info() -> dict[str, object]:
    provider = _configured_location_provider(get_settings())
    return {
        "configured": provider is not None,
        "providerName": "Geoapify" if provider == "geoapify" else (
            "Privacy-reviewed self-hosted geocoder" if provider == "nominatim" else None
        ),
        "privacyUrl": _GEOAPIFY_PRIVACY_URL if provider == "geoapify" else None,
        "mapPreviewAvailable": provider == "geoapify",
    }


@router.get("/locations/districts")
def get_districts(
    state_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, District, District.state_id, state_id, search)


@router.get("/locations/sub-districts")
def get_sub_districts(
    district_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, SubDistrict, SubDistrict.district_id, district_id, search)


@router.get("/locations/cities")
def get_cities(
    sub_district_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, City, City.sub_district_id, sub_district_id, search)


@router.get("/locations/villages")
def get_villages(
    sub_district_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, Village, Village.sub_district_id, sub_district_id, search)


@router.get("/locations/localities")
def get_localities(
    city_id: str | None = Query(default=None, max_length=64),
    village_id: str | None = Query(default=None, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    if bool(city_id) == bool(village_id):
        raise AppError(422, "SETTLEMENT_REQUIRED", "Select one city or village first.")
    parent_column = Locality.city_id if city_id else Locality.village_id
    return _location_rows(db, Locality, parent_column, city_id or village_id, search)


@router.get("/locations/wards")
def get_wards(
    locality_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, Ward, Ward.locality_id, locality_id, search)


@router.get("/locations/gram-panchayats")
def get_gram_panchayats(
    sub_district_id: str = Query(min_length=1, max_length=64),
    search: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[dict]:
    return _location_rows(db, GramPanchayat, GramPanchayat.sub_district_id, sub_district_id, search)


@router.get("/locations/postal-codes")
def get_postal_codes(
    district_id: str = Query(min_length=1, max_length=64),
    locality_id: str | None = Query(default=None, max_length=64),
    search: str | None = Query(default=None, max_length=6, pattern=r"^\d{0,6}$"),
    db: Session = Depends(get_db),
) -> list[dict]:
    statement = select(PostalCode.id, PostalCode.pin_code, PostalCode.source_code).where(
        PostalCode.district_id == district_id,
    )
    if locality_id:
        statement = statement.where(
            (PostalCode.locality_id == locality_id) | (PostalCode.locality_id.is_(None)),
        )
    if search:
        statement = statement.where(PostalCode.pin_code.startswith(search))
    return [
        {"id": row.id, "name": row.pin_code, "code": row.source_code}
        for row in db.execute(statement.order_by(PostalCode.pin_code).limit(500))
    ]


@router.post("/locations/reverse-geocode")
async def reverse_geocode(payload: ReverseGeocodeRequest) -> dict:
    if not payload.shareWithConfiguredProvider:
        raise AppError(
            400,
            "LOCATION_SHARING_NOT_CONFIRMED",
            "Confirm sharing the location with the configured provider to continue.",
        )

    settings = get_settings()
    provider = _configured_location_provider(settings)
    if provider is None:
        raise AppError(
            503,
            "GEOCODER_NOT_CONFIGURED",
            "A reviewed and approved location provider is not configured. Use manual selection.",
        )

    cache_key = _geocoder_cache_key(payload.latitude, payload.longitude)
    address = _get_cached_geocoder_address(cache_key)
    if address is None:
        rate_limiter.check(f"reverse-geocode:{provider}", limit=1, window_seconds=1)
        if provider == "geoapify":
            url = _GEOAPIFY_REVERSE_URL
            params = {
                "lat": payload.latitude,
                "lon": payload.longitude,
                "format": "json",
                "apiKey": settings.geoapify_api_key.strip(),
            }
            headers = {}
        else:
            url = settings.nominatim_reverse_url.strip()
            params = {
                "format": "jsonv2",
                "lat": payload.latitude,
                "lon": payload.longitude,
                "zoom": 18,
                "addressdetails": 1,
            }
            headers = {"User-Agent": f"{settings.app_name}/0.2 (academic location lookup)"}
        try:
            async with httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client:
                response = await client.get(
                    url,
                    params=params,
                    headers=headers,
                )
                response.raise_for_status()
                result = response.json()
        except httpx.TimeoutException as exc:
            raise AppError(504, "GEOCODER_TIMEOUT", "Location lookup timed out. Use manual selection or try again.") from exc
        except httpx.HTTPStatusError as exc:
            raise AppError(502, "GEOCODER_UNAVAILABLE", "The location provider could not complete the lookup.") from exc
        except httpx.RequestError as exc:
            raise AppError(502, "GEOCODER_UNAVAILABLE", "The location provider is currently unreachable.") from exc
        except ValueError as exc:
            raise AppError(502, "GEOCODER_INVALID_RESPONSE", "The location provider returned an invalid response.") from exc

        provider_address = _normalize_geocoder_address(provider, result)
        if provider_address is None:
            raise AppError(404, "LOCATION_NOT_FOUND", "No address details were found for this location.")
        address = provider_address
    country_code = address.get("country_code")
    if not isinstance(country_code, str) or country_code.upper() != "IN":
        raise AppError(422, "LOCATION_OUTSIDE_INDIA", "Reverse lookup did not identify an Indian location.")
    _cache_geocoder_address(cache_key, address)

    return {
        "countryCode": "IN",
        "stateName": address.get("state"),
        "districtName": address.get("state_district") or address.get("district") or address.get("county"),
        "subDistrictName": address.get("subdistrict"),
        "cityName": address.get("city") or address.get("town") or address.get("municipality"),
        "villageName": address.get("village") or address.get("hamlet"),
        "localityName": address.get("suburb") or address.get("neighbourhood"),
        "wardName": address.get("quarter") or address.get("neighbourhood"),
        "pinCode": address.get("postcode"),
        "accuracyMeters": payload.accuracyMeters,
        "isAccurate": payload.accuracyMeters <= 500,
        "source": "Geoapify" if provider == "geoapify" else "Privacy-reviewed geocoder",
        "attribution": (
            "© Geoapify, © OpenStreetMap contributors"
            if provider == "geoapify"
            else "© OpenStreetMap contributors"
        ),
    }


@router.post("/locations/map-preview")
async def location_map_preview(payload: ReverseGeocodeRequest) -> Response:
    if not payload.shareWithConfiguredProvider:
        raise AppError(
            400,
            "LOCATION_SHARING_NOT_CONFIRMED",
            "Confirm sharing the location with the configured provider to continue.",
        )

    settings = get_settings()
    provider = _configured_location_provider(settings)
    if provider != "geoapify":
        raise AppError(
            503,
            "MAP_PROVIDER_NOT_CONFIGURED",
            "A reviewed map provider is not configured. Continue without a map preview.",
        )

    rate_limiter.check("location-map-preview:geoapify", limit=1, window_seconds=1)
    params = {
        "style": "osm-carto",
        "width": 640,
        "height": 360,
        "format": "png",
        "center": f"lonlat:{payload.longitude},{payload.latitude}",
        "zoom": 15,
        "marker": (
            f"lonlat:{payload.longitude},{payload.latitude};"
            "color:#B85E43;size:small"
        ),
        "apiKey": settings.geoapify_api_key.strip(),
    }
    image = bytearray()
    try:
        async with (
            httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client,
            client.stream("GET", _GEOAPIFY_STATIC_MAP_URL, params=params) as upstream,
        ):
            upstream.raise_for_status()
            media_type = upstream.headers.get("content-type", "").split(";", maxsplit=1)[0].lower()
            content_length = upstream.headers.get("content-length")
            if media_type != "image/png" or (
                content_length is not None
                and (
                    not content_length.isdecimal()
                    or int(content_length) > 2_000_000
                )
            ):
                raise AppError(
                    502,
                    "MAP_PROVIDER_INVALID_RESPONSE",
                    "Map provider returned an invalid image.",
                )
            async for chunk in upstream.aiter_bytes():
                image.extend(chunk)
                if len(image) > 2_000_000:
                    raise AppError(
                        502,
                        "MAP_PROVIDER_INVALID_RESPONSE",
                        "Map provider returned an invalid image.",
                    )
    except httpx.TimeoutException as exc:
        raise AppError(504, "MAP_PROVIDER_TIMEOUT", "Map preview timed out.") from exc
    except httpx.HTTPStatusError as exc:
        raise AppError(502, "MAP_PROVIDER_UNAVAILABLE", "Map preview is currently unavailable.") from exc
    except httpx.RequestError as exc:
        raise AppError(502, "MAP_PROVIDER_UNAVAILABLE", "Map preview is currently unavailable.") from exc

    if not image:
        raise AppError(502, "MAP_PROVIDER_INVALID_RESPONSE", "Map provider returned an invalid image.")
    return Response(
        content=bytes(image),
        media_type="image/png",
        headers={
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/citizens/address")
def update_citizen_address(
    payload: CitizenAddressRequest,
    user: User = Depends(require_roles(*_CITIZEN_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    try:
        address = save_citizen_address(db, user.id, payload)
        db.commit()
        db.refresh(address)
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "ADDRESS_CONFLICT", "The address could not be saved. Review its location selections.") from exc
    return {"saved": True, "locationMethod": address.location_method}


@router.get("/citizens/electoral-details")
def get_citizen_electoral_details(
    user: User = Depends(require_roles(*_CITIZEN_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    citizen = db.scalar(select(CitizenProfile).where(CitizenProfile.user_id == user.id))
    if citizen is None:
        raise AppError(404, "CITIZEN_PROFILE_NOT_FOUND", "Citizen profile was not found.")

    is_roll_verified = citizen.electoral_roll_status == "verified"
    station = None
    if is_roll_verified and citizen.polling_station:
        station = db.scalar(
            select(PollingStation).where(PollingStation.code == citizen.polling_station),
        )
    return {
        "assemblyConstituency": None,
        "parliamentaryConstituency": None,
        "electoralDistrict": citizen.district if is_roll_verified else None,
        "pollingStationNumber": station.code if station else None,
        "pollingStationName": station.name if station else None,
        "pollingStationAddress": station.address if station else None,
        "electoralRollVerificationStatus": citizen.electoral_roll_status,
        "electoralDetailsStatus": "authorized_station_record" if station else "pending_authorized_record",
    }
