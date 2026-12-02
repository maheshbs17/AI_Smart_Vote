from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.locations import (
    CitizenAddress,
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


def _require_record(db: Session, model: type, record_id: str | None, label: str):
    if record_id is None:
        return None
    record = db.get(model, record_id)
    if record is None:
        raise AppError(422, "INVALID_LOCATION_REFERENCE", f"Selected {label} is unavailable.")
    return record


def save_citizen_address(
    db: Session,
    user_id: str,
    payload: CitizenAddressRequest,
) -> CitizenAddress:
    state = _require_record(db, State, payload.stateId, "state")
    district = _require_record(db, District, payload.districtId, "district")
    sub_district = _require_record(db, SubDistrict, payload.subDistrictId, "sub-district")
    city = _require_record(db, City, payload.cityId, "city")
    village = _require_record(db, Village, payload.villageId, "village")
    locality = _require_record(db, Locality, payload.localityId, "locality")
    ward = _require_record(db, Ward, payload.wardId, "ward")
    gram_panchayat = _require_record(db, GramPanchayat, payload.gramPanchayatId, "gram panchayat")
    postal_code = _require_record(db, PostalCode, payload.postalCodeId, "PIN code")

    if district and not state:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent state for this district.")
    if sub_district and not district:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent district for this sub-district.")
    if (city or village) and not sub_district:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent sub-district for this settlement.")
    if (city and payload.settlementType != "city") or (village and payload.settlementType != "village"):
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Settlement type does not match the selected record.")
    if locality and not (city or village):
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent city or village for this locality.")
    if ward and not locality:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent locality for this ward.")
    if gram_panchayat and not sub_district:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the parent sub-district for this Gram Panchayat.")
    if gram_panchayat and payload.areaType != "rural":
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Gram Panchayat must be used for a rural location.")
    if postal_code and not district:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Select the district for this PIN code.")
    if payload.settlementType == "city" and payload.villageId:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "A village cannot be selected as a city.")
    if payload.settlementType == "village" and payload.cityId:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "A city cannot be selected as a village.")
    if district and state and district.state_id != state.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "District does not belong to the selected state.")
    if sub_district and district and sub_district.district_id != district.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Sub-district does not belong to the selected district.")
    if city and sub_district and city.sub_district_id != sub_district.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "City does not belong to the selected sub-district.")
    if village and sub_district and village.sub_district_id != sub_district.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Village does not belong to the selected sub-district.")
    expected_settlement = city.id if city else None
    expected_village = village.id if village else None
    if locality and (
        locality.city_id != expected_settlement or locality.village_id != expected_village
    ):
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Locality does not belong to the selected settlement.")
    if ward and locality and ward.locality_id != locality.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Ward does not belong to the selected locality.")
    if gram_panchayat and sub_district and gram_panchayat.sub_district_id != sub_district.id:
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "Gram Panchayat does not belong to the selected sub-district.")
    if postal_code and (
        postal_code.pin_code != payload.pinCode
        or (district and postal_code.district_id != district.id)
        or (
            postal_code.locality_id is not None
            and (locality is None or postal_code.locality_id != locality.id)
        )
    ):
        raise AppError(422, "INVALID_LOCATION_HIERARCHY", "PIN code does not match the selected location.")

    address = db.scalar(select(CitizenAddress).where(CitizenAddress.user_id == user_id))
    if address is None:
        address = CitizenAddress(user_id=user_id)
        db.add(address)

    address.country_code = payload.countryCode
    address.state_id = payload.stateId
    address.district_id = payload.districtId
    address.sub_district_id = payload.subDistrictId
    address.city_id = payload.cityId
    address.village_id = payload.villageId
    address.locality_id = payload.localityId
    address.ward_id = payload.wardId
    address.gram_panchayat_id = payload.gramPanchayatId
    address.postal_code_id = payload.postalCodeId
    address.state_name = payload.stateName
    address.district_name = payload.districtName
    address.sub_district_name = payload.subDistrictName
    address.settlement_type = payload.settlementType
    address.settlement_name = payload.settlementName
    address.locality_name = payload.localityName
    address.ward_name = payload.wardName
    address.gram_panchayat_name = payload.gramPanchayatName
    address.local_government_name = payload.localGovernmentName
    address.area_type = payload.areaType
    address.pin_code = payload.pinCode
    address.house_number = payload.houseNumber
    address.street = payload.street
    address.full_address = payload.fullAddress
    address.location_method = payload.locationMethod
    return address
