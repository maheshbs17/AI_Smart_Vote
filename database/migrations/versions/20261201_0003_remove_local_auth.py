"""Remove local password hashes and cookie sessions.

Revision ID: 20261201_0003
Revises: 20261201_0002
Create Date: 2026-12-01 16:20:00
"""

from alembic import op

revision = "20261201_0003"
down_revision = "20261201_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_table("auth_sessions")
    for column in ("password_hash", "failed_login_attempts", "locked_until", "mfa_enabled"):
        op.drop_column("users", column)


def downgrade() -> None:
    raise RuntimeError(
        "Local authentication credentials cannot be restored by migration. "
        "Restore a database backup and review the Supabase auth migration manually."
    )
