"""Add indexes declared by the SQLAlchemy models.

Revision ID: 20261201_0006
Revises: 20261201_0005
Create Date: 2026-12-01 22:00:00
"""

from alembic import op

revision = "20261201_0006"
down_revision = "20261201_0005"
branch_labels = None
depends_on = None

_INDEXES = (
    ("ix_audit_events_action", "audit_events", ("action",)),
    ("ix_audit_events_timestamp", "audit_events", ("timestamp",)),
    ("ix_biometric_consent_records_user_id", "biometric_consent_records", ("user_id",)),
    ("ix_biometric_templates_user_id", "biometric_templates", ("user_id",)),
    ("ix_candidates_election_id", "candidates", ("election_id",)),
    ("ix_constituencies_district", "constituencies", ("district",)),
    ("ix_constituencies_state", "constituencies", ("state",)),
    ("ix_election_eligibility_citizen_id", "election_eligibility", ("citizen_id",)),
    ("ix_election_eligibility_election_id", "election_eligibility", ("election_id",)),
    ("ix_polling_stations_constituency_id", "polling_stations", ("constituency_id",)),
    ("ix_research_measurements_experiment_id", "research_measurements", ("experiment_id",)),
    ("ix_secret_ballots_election_id", "secret_ballots", ("election_id",)),
    ("ix_secret_ballots_selection_id", "secret_ballots", ("selection_id",)),
    ("ix_verification_sessions_election_id", "verification_sessions", ("election_id",)),
    ("ix_verification_sessions_user_id", "verification_sessions", ("user_id",)),
    ("ix_vote_receipts_election_id", "vote_receipts", ("election_id",)),
)


def upgrade() -> None:
    for index_name, table_name, columns in _INDEXES:
        op.create_index(index_name, table_name, list(columns))


def downgrade() -> None:
    for index_name, table_name, _ in reversed(_INDEXES):
        op.drop_index(index_name, table_name=table_name)
