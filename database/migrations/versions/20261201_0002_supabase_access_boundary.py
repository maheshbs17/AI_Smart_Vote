"""Restrict direct Supabase data access and provision private storage buckets.

Revision ID: 20261201_0002
Revises: 20261201_0001
Create Date: 2026-12-01 16:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "20261201_0002"
down_revision = "20261201_0001"
branch_labels = None
depends_on = None

_APPLICATION_TABLES = (
    "users",
    "constituencies",
    "polling_stations",
    "citizens",
    "electoral_roll_entries",
    "elections",
    "candidates",
    "election_eligibility",
    "biometric_consent_records",
    "biometric_templates",
    "verification_sessions",
    "secret_ballots",
    "vote_receipts",
    "audit_events",
    "security_incidents",
    "research_experiments",
    "research_measurements",
)

_PRIVATE_BUCKETS = (
    ("citizen-profile-photos", 5_242_880, ["image/jpeg", "image/png", "image/webp"]),
    ("candidate-photos", 5_242_880, ["image/jpeg", "image/png", "image/webp"]),
    ("candidate-nominations", 10_485_760, ["application/pdf"]),
    ("election-documents", 10_485_760, ["application/pdf"]),
    ("audit-reports", 10_485_760, ["application/pdf", "text/csv"]),
    ("research-reports", 10_485_760, ["application/pdf", "text/csv"]),
)


def upgrade() -> None:
    op.execute(
        "ALTER DEFAULT PRIVILEGES IN SCHEMA public "
        "REVOKE ALL ON TABLES FROM anon, authenticated"
    )
    op.execute("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated")

    for table in _APPLICATION_TABLES:
        op.execute(f'ALTER TABLE public."{table}" ENABLE ROW LEVEL SECURITY')

    storage_objects_rls = op.get_bind().execute(
        sa.text(
            "SELECT c.relrowsecurity "
            "FROM pg_class c "
            "JOIN pg_namespace n ON n.oid = c.relnamespace "
            "WHERE n.nspname = 'storage' AND c.relname = 'objects'"
        ),
    ).scalar_one_or_none()
    if not storage_objects_rls:
        raise RuntimeError(
            "Supabase-managed storage.objects must have RLS enabled before applying this migration.",
        )

    for bucket_id, file_size_limit, mime_types in _PRIVATE_BUCKETS:
        op.execute(
            """
            INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
            VALUES (
                '{bucket_id}',
                '{bucket_id}',
                false,
                {file_size_limit},
                ARRAY[{mime_values}]::text[]
            )
            ON CONFLICT (id) DO NOTHING
            """.format(
                bucket_id=bucket_id,
                file_size_limit=file_size_limit,
                mime_values=", ".join(f"'{mime}'" for mime in mime_types),
            ),
        )


def downgrade() -> None:
    for table in reversed(_APPLICATION_TABLES):
        op.execute(f'ALTER TABLE public."{table}" DISABLE ROW LEVEL SECURITY')

    for bucket_id, _, _ in _PRIVATE_BUCKETS:
        op.execute(
            f"""
            DELETE FROM storage.buckets
            WHERE id = '{bucket_id}'
              AND NOT EXISTS (
                  SELECT 1 FROM storage.objects WHERE bucket_id = '{bucket_id}'
              )
            """,
        )
