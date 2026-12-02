# Architecture

## System overview

The application is a browser client using Supabase Auth and a FastAPI service
connected to Supabase PostgreSQL. The browser is an untrusted presentation
layer. The API owns application-role authorization, eligibility, election
state, biometric verification-session issuance, ballot submission, and result
publication decisions.

```text
React + TypeScript + Vite
          | Supabase JS Auth (publishable key)
          v
     Supabase Auth
          | access token (bearer)
          v
FastAPI -------------------- Supabase Storage (private buckets)
  |-- JWT verification, application authorization, validation
  |-- election and voter services
  |-- verification-session orchestration
  |-- ballot and publication services
  |-- audit and research services
  |-- biometric adapters (face / liveness / iris)
          |
          v
Supabase PostgreSQL <--- SQLAlchemy models / Alembic migrations
```

The UI has separate route groups for voter, administrator, auditor, and
researcher experiences. Shared components and API clients live in the frontend
common layer; role-specific controls do not replace backend authorization.

The current repository configures Supabase Auth in the browser, verifies
asymmetric Supabase JWTs in FastAPI, and includes SQLAlchemy/Alembic schema
migrations. `/api/v1/health/ready` checks PostgreSQL connectivity and compares
the database Alembic revision with the repository's migration heads. The
workspace is connected to its Supabase PostgreSQL project through local
environment configuration. The schema and RLS/storage policies remain
partial; SMTP delivery, live email confirmation, and
role-specific authorization are not configured or verified. See
`DATABASE.md` and `TASKS.md`.

## Backend boundaries

- **API layer:** Pydantic request/response validation, authentication
  dependencies, role guards, and HTTP error mapping.
- **Services:** transaction boundaries and business rules. Route handlers
  should not independently implement voting or election-state rules.
- **Persistence:** SQLAlchemy models and repositories; schema changes are
  Alembic migrations, not runtime table creation.
- **Security:** Supabase token verification, backend role/object checks, rate
  limits, template encryption, and audit-safe event recording. Supabase Auth
  handles citizen and official email/password authentication, email confirmation,
  and session lifecycle; the API does not maintain password hashes or its own
  login session table.
- **AI engine:** isolated adapters for face embedding/matching, liveness, and
  iris segmentation/matching. The API reports unavailable models or quality
  failures explicitly. It must not substitute a heuristic for a missing
  identity model.
- **Research:** persist experiment protocols and actual observations; calculate
  metrics from recorded outcomes, never from placeholder constants.

## Data model

Required entities are Users, Voters, BiometricTemplates, Elections, Candidates,
VotingStatus, Ballots, VerificationSessions, ConsentRecords, and AuditEvents.
Use foreign keys, appropriate indexes, check constraints, and migrations.

- A user has a server-enforced role. Voter profile data is separate from
  authentication credentials.
- `VotingStatus` has a database unique constraint on `(election_id, voter_id)`.
- A ballot stores an election and candidate selection, but must not have a
  voter foreign key or voter-identifying receipt. Eligibility status stores
  that the voter has voted without storing the candidate choice.
- Ballot creation and `VotingStatus` transition occur in one database
  transaction. Use row locking or an equivalent concurrency-safe approach in
  addition to the unique constraint.
- `VerificationSessions` are short-lived, voter- and election-scoped, and
  consumed at most once. Persist expiry and completion state.
- `AuditEvents` record actor, action, timestamp, and safe metadata; never attach
  candidate selections to voter identity events.
- Results are aggregated only after election closure and remain unavailable
  until an authorized publication flag/state is set.
- Consent records preserve the policy version and decision. Template deletion
  removes or cryptographically erases the corresponding protected template.

## Voting transaction

1. The voter requests an eligible election ballot after completing required
   verification.
2. The API validates the authenticated role, current election state,
   eligibility, and unexpired unused verification session.
3. On submission, the service opens a database transaction, locks the
   voter's election eligibility row (or uses equivalent serializable/unique
   constraint protection), rechecks all preconditions, records a ballot with
   no voter identifier, marks the status as voted, and consumes the session.
4. Commit all writes together. On any failure, roll back all writes and return
   a non-sensitive error.
5. Return a random generic receipt that cannot be used to recover the
   selection or voter identity.

Do not include the candidate identifier in audit events, application logs,
analytics, or the receipt. Result aggregation must not expose standings before
publication.

## Authentication and authorization

Use Supabase Auth for login, registration, email confirmation, session refresh,
and logout. Citizens register and sign in with email and password. The API
verifies the confirmed email before creating the citizen profile. A phone number
is optional contact information. Official access uses the separate official
sign-in page. API requests carry the Supabase bearer token;
FastAPI checks signature, trusted JWKS, issuer, audience, expiry, UUID
subject, and Auth role before loading a database-managed application profile.
Public registration always creates a citizen role. Privileged roles are
assigned only through trusted administrative provisioning, never user
metadata or client input. This prototype uses the Supabase JS default browser
session storage; XSS defenses and CSP are required. Rate-limit registration,
enrollment, verification, and vote submission endpoints.

## Biometric processing

Biometric providers are explicit, replaceable adapters. They check model and
runtime availability at startup or operation time and produce an unavailable
error rather than successful verification when setup is incomplete. Keep
thresholds and model/version metadata explicit and documented. Reject
low-quality captures. Do not persist raw capture data unless a documented,
consented research protocol requires it, and then apply retention controls.

Face and iris template formats and encryption key handling must be versioned.
Keys come from environment-provided secrets or a production secret manager,
never source control. The local prototype must clearly document if its
deployment key management is not production-grade.

## Development and deployment

Use environment variables for `DATABASE_URL`, `SUPABASE_URL`,
`SUPABASE_PUBLISHABLE_KEY`, template encryption keys, allowed origins, and model
paths. The browser receives only `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`. Commit placeholders only. Alembic owns schema
lifecycle. Compose runs application services; Supabase PostgreSQL is external.

Compose topology is `frontend` -> `api` -> external Supabase PostgreSQL;
Redis is retained for existing worker configuration. Local Vite development
proxies `/api` to FastAPI. Process health does not require PostgreSQL;
readiness returns HTTP 503 if `DATABASE_URL` is absent or the database cannot
be reached.

The application is an academic prototype, not a certified election system.
Document model licensing, camera and lighting constraints, demographic
performance limitations, presentation attacks, voter coercion, administrator
compromise, and ballot-secrecy residual risks.
