# Agent Instructions

Before making changes, read the project requirements in `docs/PRD.md`, this
file, `docs/ARCHITECTURE.md`, and `docs/TASKS.md`. Review the implementation
and tests for the relevant feature before adding or replacing code.

## Project constraints

- This is an academic mock-election prototype, not a certified public-election
  system. Do not claim production-election suitability.
- Do not add blockchain. The project objective explicitly excludes it.
- Do not simulate biometric success, fabricate research results, or claim a
  biometric provider/model is available when it is not configured.
- Keep candidate selections separated from voter identity, status, receipts,
  audit events, and logs.
- Enforce authentication, role/object authorization, eligibility, and voting
  invariants on the backend, not only in the UI.
- Keep changes focused on the current development phase. Never mark a task
  complete until implementation and its relevant tests pass.

## Implementation conventions

- Frontend: React, TypeScript, Vite, Tailwind CSS; strict type checking and
  accessible, responsive UI. Use the existing API service and shared patterns.
- Backend: FastAPI, Pydantic, SQLAlchemy 2, PostgreSQL, Alembic. Keep request
  validation in schemas, business rules in services, and transactions around
  multi-record operations.
- Add database schema changes through Alembic migrations; do not create
  production tables from application startup.
- Load credentials and keys from ignored local environment files or a secret
  manager. Keep placeholders in `.env.example`; do not commit secrets.
- Add focused tests for behavior being introduced. Preserve existing behavior
  and run the narrowest relevant tests plus type/build checks.

## Local checks

- Backend: `python -m pytest backend\tests -q` with `PYTHONPATH=backend`.
- Frontend: `npm --prefix frontend test` and
  `npm --prefix frontend run build`.
- Local stack: `docker compose up --build` when Docker Compose is available.
- Update `docs/TASKS.md` with completed/pending/blocked status and actual
  validation evidence.
