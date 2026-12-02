from sqlalchemy import CheckConstraint, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class State(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "states"
    __table_args__ = (UniqueConstraint("source_code", name="uq_states_source_code"),)

    source_code: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="IN")


class District(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "districts"
    __table_args__ = (
        UniqueConstraint("state_id", "source_code", name="uq_district_state_source"),
        Index("ix_districts_state_name", "state_id", "name"),
    )

    source_code: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    state_id: Mapped[str] = mapped_column(ForeignKey("states.id", ondelete="RESTRICT"), nullable=False)


class SubDistrict(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "sub_districts"
    __table_args__ = (
        UniqueConstraint("district_id", "source_code", name="uq_subdistrict_district_source"),
        Index("ix_subdistricts_district_name", "district_id", "name"),
    )

    source_code: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    district_id: Mapped[str] = mapped_column(ForeignKey("districts.id", ondelete="RESTRICT"), nullable=False)


class City(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "cities"
    __table_args__ = (
        UniqueConstraint("sub_district_id", "source_code", name="uq_city_subdistrict_source"),
        Index("ix_cities_subdistrict_name", "sub_district_id", "name"),
    )

    source_code: Mapped[str] = mapped_column(String(30), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    sub_district_id: Mapped[str] = mapped_column(
        ForeignKey("sub_districts.id", ondelete="RESTRICT"),
        nullable=False,
    )


class Village(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "villages"
    __table_args__ = (
        UniqueConstraint("sub_district_id", "source_code", name="uq_village_subdistrict_source"),
        Index("ix_villages_subdistrict_name", "sub_district_id", "name"),
    )

    source_code: Mapped[str] = mapped_column(String(30), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    sub_district_id: Mapped[str] = mapped_column(
        ForeignKey("sub_districts.id", ondelete="RESTRICT"),
        nullable=False,
    )


class Locality(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "localities"
    __table_args__ = (
        CheckConstraint(
            "(city_id IS NOT NULL AND village_id IS NULL) OR "
            "(city_id IS NULL AND village_id IS NOT NULL)",
            name="ck_localities_single_settlement_parent",
        ),
        Index("ix_localities_name", "name"),
    )

    name: Mapped[str] = mapped_column(String(150), nullable=False)
    city_id: Mapped[str | None] = mapped_column(ForeignKey("cities.id", ondelete="RESTRICT"))
    village_id: Mapped[str | None] = mapped_column(ForeignKey("villages.id", ondelete="RESTRICT"))
    source_code: Mapped[str | None] = mapped_column(String(30))


class Ward(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "wards"
    __table_args__ = (
        UniqueConstraint("locality_id", "source_code", name="uq_ward_locality_source"),
        Index("ix_wards_locality_name", "locality_id", "name"),
    )

    source_code: Mapped[str | None] = mapped_column(String(30))
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    locality_id: Mapped[str] = mapped_column(ForeignKey("localities.id", ondelete="RESTRICT"), nullable=False)


class GramPanchayat(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "gram_panchayats"
    __table_args__ = (
        UniqueConstraint("sub_district_id", "source_code", name="uq_panchayat_subdistrict_source"),
        Index("ix_gram_panchayats_subdistrict_name", "sub_district_id", "name"),
    )

    source_code: Mapped[str] = mapped_column(String(30), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    sub_district_id: Mapped[str] = mapped_column(
        ForeignKey("sub_districts.id", ondelete="RESTRICT"),
        nullable=False,
    )


class PostalCode(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "postal_codes"
    __table_args__ = (
        CheckConstraint("length(pin_code) = 6", name="ck_postal_codes_six_digits"),
        UniqueConstraint("pin_code", "locality_id", name="uq_postal_code_locality"),
        Index("ix_postal_codes_district_pin", "district_id", "pin_code"),
    )

    pin_code: Mapped[str] = mapped_column(String(6), nullable=False)
    district_id: Mapped[str] = mapped_column(ForeignKey("districts.id", ondelete="RESTRICT"), nullable=False)
    locality_id: Mapped[str | None] = mapped_column(ForeignKey("localities.id", ondelete="RESTRICT"))
    source_code: Mapped[str | None] = mapped_column(String(40))


class CitizenAddress(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "citizen_addresses"
    __table_args__ = (
        CheckConstraint("area_type IN ('urban', 'rural')", name="ck_citizen_addresses_area_type"),
        CheckConstraint("length(pin_code) = 6", name="ck_citizen_addresses_pin"),
        UniqueConstraint("user_id", name="uq_citizen_addresses_user"),
        CheckConstraint("settlement_type IN ('city', 'village')", name="ck_citizen_addresses_settlement"),
        CheckConstraint("location_method IN ('manual', 'gps')", name="ck_citizen_addresses_method"),
    )

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="IN")
    state_id: Mapped[str | None] = mapped_column(ForeignKey("states.id", ondelete="SET NULL"))
    district_id: Mapped[str | None] = mapped_column(ForeignKey("districts.id", ondelete="SET NULL"))
    sub_district_id: Mapped[str | None] = mapped_column(ForeignKey("sub_districts.id", ondelete="SET NULL"))
    city_id: Mapped[str | None] = mapped_column(ForeignKey("cities.id", ondelete="SET NULL"))
    village_id: Mapped[str | None] = mapped_column(ForeignKey("villages.id", ondelete="SET NULL"))
    locality_id: Mapped[str | None] = mapped_column(ForeignKey("localities.id", ondelete="SET NULL"))
    ward_id: Mapped[str | None] = mapped_column(ForeignKey("wards.id", ondelete="SET NULL"))
    gram_panchayat_id: Mapped[str | None] = mapped_column(
        ForeignKey("gram_panchayats.id", ondelete="SET NULL"),
    )
    postal_code_id: Mapped[str | None] = mapped_column(ForeignKey("postal_codes.id", ondelete="SET NULL"))
    state_name: Mapped[str] = mapped_column(String(120), nullable=False)
    district_name: Mapped[str] = mapped_column(String(120), nullable=False)
    sub_district_name: Mapped[str | None] = mapped_column(String(120))
    settlement_type: Mapped[str] = mapped_column(String(10), nullable=False)
    settlement_name: Mapped[str] = mapped_column(String(150), nullable=False)
    locality_name: Mapped[str | None] = mapped_column(String(150))
    ward_name: Mapped[str | None] = mapped_column(String(150))
    gram_panchayat_name: Mapped[str | None] = mapped_column(String(150))
    local_government_name: Mapped[str | None] = mapped_column(String(150))
    area_type: Mapped[str] = mapped_column(String(10), nullable=False)
    pin_code: Mapped[str] = mapped_column(String(6), nullable=False)
    house_number: Mapped[str | None] = mapped_column(String(80))
    street: Mapped[str | None] = mapped_column(String(200))
    full_address: Mapped[str] = mapped_column(String(500), nullable=False)
    location_method: Mapped[str] = mapped_column(String(10), nullable=False, default="manual")
