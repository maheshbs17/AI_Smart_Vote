"""Add location reference records and private citizen addresses.

Revision ID: 20261201_0005
Revises: 20261201_0004
Create Date: 2026-12-01 21:00:00
"""

from alembic import op
import sqlalchemy as sa

revision = "20261201_0005"
down_revision = "20261201_0004"
branch_labels = None
depends_on = None

_REFERENCE_TABLES = (
    "states",
    "districts",
    "sub_districts",
    "cities",
    "villages",
    "localities",
    "wards",
    "gram_panchayats",
    "postal_codes",
)


def _timestamps() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    ]


def upgrade() -> None:
    op.create_table(
        "states",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_code", sa.String(length=20), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False, unique=True),
        sa.Column("country_code", sa.String(length=2), nullable=False, server_default="IN"),
        sa.UniqueConstraint("source_code", name="uq_states_source_code"),
        *_timestamps(),
    )
    op.create_table(
        "districts",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_code", sa.String(length=20), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("state_id", sa.String(length=36), sa.ForeignKey("states.id", ondelete="RESTRICT"), nullable=False),
        sa.UniqueConstraint("state_id", "source_code", name="uq_district_state_source"),
        *_timestamps(),
    )
    op.create_index("ix_districts_state_name", "districts", ["state_id", "name"])
    op.create_table(
        "sub_districts",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_code", sa.String(length=20), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column(
            "district_id",
            sa.String(length=36),
            sa.ForeignKey("districts.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.UniqueConstraint("district_id", "source_code", name="uq_subdistrict_district_source"),
        *_timestamps(),
    )
    op.create_index("ix_subdistricts_district_name", "sub_districts", ["district_id", "name"])
    for table_name in ("cities", "villages"):
        prefix = "city" if table_name == "cities" else "village"
        op.create_table(
            table_name,
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("source_code", sa.String(length=30), nullable=False),
            sa.Column("name", sa.String(length=150), nullable=False),
            sa.Column(
                "sub_district_id",
                sa.String(length=36),
                sa.ForeignKey("sub_districts.id", ondelete="RESTRICT"),
                nullable=False,
            ),
            sa.UniqueConstraint(
                "sub_district_id",
                "source_code",
                name=f"uq_{prefix}_subdistrict_source",
            ),
            *_timestamps(),
        )
        op.create_index(
            f"ix_{table_name}_subdistrict_name",
            table_name,
            ["sub_district_id", "name"],
        )
    op.create_table(
        "localities",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("city_id", sa.String(length=36), sa.ForeignKey("cities.id", ondelete="RESTRICT")),
        sa.Column("village_id", sa.String(length=36), sa.ForeignKey("villages.id", ondelete="RESTRICT")),
        sa.Column("source_code", sa.String(length=30)),
        sa.CheckConstraint(
            "(city_id IS NOT NULL AND village_id IS NULL) OR "
            "(city_id IS NULL AND village_id IS NOT NULL)",
            name="ck_localities_single_settlement_parent",
        ),
        *_timestamps(),
    )
    op.create_index("ix_localities_name", "localities", ["name"])
    op.create_table(
        "wards",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_code", sa.String(length=30)),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column(
            "locality_id",
            sa.String(length=36),
            sa.ForeignKey("localities.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.UniqueConstraint("locality_id", "source_code", name="uq_ward_locality_source"),
        *_timestamps(),
    )
    op.create_index("ix_wards_locality_name", "wards", ["locality_id", "name"])
    op.create_table(
        "gram_panchayats",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_code", sa.String(length=30), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column(
            "sub_district_id",
            sa.String(length=36),
            sa.ForeignKey("sub_districts.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.UniqueConstraint("sub_district_id", "source_code", name="uq_panchayat_subdistrict_source"),
        *_timestamps(),
    )
    op.create_index(
        "ix_gram_panchayats_subdistrict_name",
        "gram_panchayats",
        ["sub_district_id", "name"],
    )
    op.create_table(
        "postal_codes",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("pin_code", sa.String(length=6), nullable=False),
        sa.Column(
            "district_id",
            sa.String(length=36),
            sa.ForeignKey("districts.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "locality_id",
            sa.String(length=36),
            sa.ForeignKey("localities.id", ondelete="RESTRICT"),
        ),
        sa.Column("source_code", sa.String(length=40)),
        sa.CheckConstraint("length(pin_code) = 6", name="ck_postal_codes_six_digits"),
        sa.UniqueConstraint("pin_code", "locality_id", name="uq_postal_code_locality"),
        *_timestamps(),
    )
    op.create_index("ix_postal_codes_district_pin", "postal_codes", ["district_id", "pin_code"])

    op.create_table(
        "citizen_addresses",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column(
            "user_id",
            sa.String(length=36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("country_code", sa.String(length=2), nullable=False, server_default="IN"),
        sa.Column("state_id", sa.String(length=36), sa.ForeignKey("states.id", ondelete="SET NULL")),
        sa.Column("district_id", sa.String(length=36), sa.ForeignKey("districts.id", ondelete="SET NULL")),
        sa.Column(
            "sub_district_id",
            sa.String(length=36),
            sa.ForeignKey("sub_districts.id", ondelete="SET NULL"),
        ),
        sa.Column("city_id", sa.String(length=36), sa.ForeignKey("cities.id", ondelete="SET NULL")),
        sa.Column("village_id", sa.String(length=36), sa.ForeignKey("villages.id", ondelete="SET NULL")),
        sa.Column("locality_id", sa.String(length=36), sa.ForeignKey("localities.id", ondelete="SET NULL")),
        sa.Column("ward_id", sa.String(length=36), sa.ForeignKey("wards.id", ondelete="SET NULL")),
        sa.Column(
            "gram_panchayat_id",
            sa.String(length=36),
            sa.ForeignKey("gram_panchayats.id", ondelete="SET NULL"),
        ),
        sa.Column(
            "postal_code_id",
            sa.String(length=36),
            sa.ForeignKey("postal_codes.id", ondelete="SET NULL"),
        ),
        sa.Column("state_name", sa.String(length=120), nullable=False),
        sa.Column("district_name", sa.String(length=120), nullable=False),
        sa.Column("sub_district_name", sa.String(length=120)),
        sa.Column("settlement_type", sa.String(length=10), nullable=False),
        sa.Column("settlement_name", sa.String(length=150), nullable=False),
        sa.Column("locality_name", sa.String(length=150)),
        sa.Column("ward_name", sa.String(length=150)),
        sa.Column("gram_panchayat_name", sa.String(length=150)),
        sa.Column("local_government_name", sa.String(length=150)),
        sa.Column("area_type", sa.String(length=10), nullable=False),
        sa.Column("pin_code", sa.String(length=6), nullable=False),
        sa.Column("house_number", sa.String(length=80)),
        sa.Column("street", sa.String(length=200)),
        sa.Column("full_address", sa.String(length=500), nullable=False),
        sa.Column("location_method", sa.String(length=10), nullable=False, server_default="manual"),
        sa.CheckConstraint("area_type IN ('urban', 'rural')", name="ck_citizen_addresses_area_type"),
        sa.CheckConstraint("length(pin_code) = 6", name="ck_citizen_addresses_pin"),
        sa.CheckConstraint(
            "settlement_type IN ('city', 'village')",
            name="ck_citizen_addresses_settlement",
        ),
        sa.CheckConstraint(
            "location_method IN ('manual', 'gps')",
            name="ck_citizen_addresses_method",
        ),
        sa.UniqueConstraint("user_id", name="uq_citizen_addresses_user"),
        *_timestamps(),
    )

    for table_name in (*_REFERENCE_TABLES, "citizen_addresses"):
        op.execute(f'ALTER TABLE public."{table_name}" ENABLE ROW LEVEL SECURITY')
        op.execute(f'REVOKE ALL ON TABLE public."{table_name}" FROM anon, authenticated')


def downgrade() -> None:
    for table_name in ("citizen_addresses", *reversed(_REFERENCE_TABLES)):
        op.drop_table(table_name)
