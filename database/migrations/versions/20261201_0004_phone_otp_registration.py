"""Support phone OTP citizen accounts and EPIC review.

Revision ID: 20261201_0004
Revises: 20261201_0003
Create Date: 2026-12-01 20:00:00
"""

from alembic import op
import sqlalchemy as sa

revision = "20261201_0004"
down_revision = "20261201_0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        "users",
        "email",
        existing_type=sa.String(length=255),
        nullable=True,
    )
    op.alter_column("citizens", "address", existing_type=sa.String(length=255), nullable=True)
    op.alter_column("citizens", "state", existing_type=sa.String(length=100), nullable=True)
    op.alter_column("citizens", "district", existing_type=sa.String(length=100), nullable=True)
    op.alter_column(
        "citizens",
        "constituency",
        existing_type=sa.String(length=150),
        nullable=True,
    )
    op.add_column(
        "citizens",
        sa.Column("contact_email", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "citizens",
        sa.Column(
            "legacy_epic_review_requested",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "citizens",
        sa.Column(
            "epic_review_status",
            sa.String(length=40),
            nullable=False,
            server_default="not_required",
        ),
    )
    op.create_index("ix_citizens_mobile", "citizens", ["mobile"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    null_users = bind.execute(
        sa.text("SELECT count(*) FROM users WHERE email IS NULL"),
    ).scalar_one()
    null_citizen_details = bind.execute(
        sa.text(
            "SELECT count(*) FROM citizens "
            "WHERE address IS NULL OR state IS NULL OR district IS NULL OR constituency IS NULL",
        ),
    ).scalar_one()
    if null_users or null_citizen_details:
        raise RuntimeError(
            "Phone-only accounts or incomplete citizen details exist; migration cannot be downgraded safely.",
        )

    op.drop_index("ix_citizens_mobile", table_name="citizens")
    op.drop_column("citizens", "epic_review_status")
    op.drop_column("citizens", "legacy_epic_review_requested")
    op.drop_column("citizens", "contact_email")
    op.alter_column(
        "citizens",
        "constituency",
        existing_type=sa.String(length=150),
        nullable=False,
    )
    op.alter_column("citizens", "district", existing_type=sa.String(length=100), nullable=False)
    op.alter_column("citizens", "state", existing_type=sa.String(length=100), nullable=False)
    op.alter_column("citizens", "address", existing_type=sa.String(length=255), nullable=False)
    op.alter_column(
        "users",
        "email",
        existing_type=sa.String(length=255),
        nullable=False,
    )
