# API Contract

This document combines implemented endpoints and planned API contract. Current
implementation and test status is tracked in `TASKS.md`.

Base path: `/api/v1`. Use JSON request/response bodies except CSV exports.
Authenticated requests use `Authorization: Bearer <Supabase access token>`.
FastAPI validates the token's signature, issuer, audience, expiry, UUID
subject, and Auth role, then loads the application role from PostgreSQL.
Browser requests do not use cookie sessions or CSRF tokens. The server never
trusts a client-supplied role for authorization.

## Common behavior

- Validate IDs, enums, lengths, and state transitions.
- Return structured errors with a stable machine-readable `code` and a safe
  user-facing `detail`; do not expose stack traces, biometric templates, or
  internal model paths.
- Use pagination for collections and consistent timestamps in UTC.
- Require idempotency protection where retrying a request could create a
  duplicate action.
- Never return live election tallies before authorized publication.

## Implemented foundation endpoints

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/api/v1/health` | Report that the API process is serving requests | Public |
| GET | `/api/v1/health/ready` | Check database connectivity and require the database Alembic revision to match repository heads; return 503 when unavailable or behind | Public |

These endpoints report process and database readiness, not Supabase project
provisioning or election authorization.

## Current Supabase connection check (2026-12-01)

The browser project URL and publishable key are loaded from ignored local
configuration. A prior read-only Supabase Auth health request returned HTTP
200. The last inspected public Auth settings reported phone authentication
disabled and email authentication enabled. Confirmation and recovery email
delivery remain unverified. A SQLAlchemy
`SELECT 1` succeeded against hosted PostgreSQL. Migrations through
`20261201_0006` were applied after confirming the `public` schema was empty;
`alembic check` reports no drift, and `/api/v1/health/ready` reports the
database connected with current migrations. Role-specific RLS and Storage
authorization remain untested; no citizen records were written.
Development demo sessions may read only the public election, constituency, and
published-results endpoints. Consent, enrollment, and other writes remain
blocked in demo mode; recording consent requires an authenticated citizen
session.

## Location APIs

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/locations/provider-info` | Report safe provider configuration and privacy notice URL; no API key values | Public |
| GET | `/locations/states`, `/locations/districts`, `/locations/sub-districts`, `/locations/cities`, `/locations/villages`, `/locations/localities`, `/locations/wards`, `/locations/gram-panchayats`, `/locations/postal-codes` | Read imported non-personal location reference data | Public |
| POST | `/locations/reverse-geocode` | Resolve a user-consented GPS coordinate through the configured backend provider | Public; explicit location-sharing consent required |
| POST | `/locations/map-preview` | Proxy a static map image through FastAPI; image is not persisted | Public; explicit location-sharing consent required; Geoapify configuration required |
| POST | `/citizens/address` | Save the authenticated citizen's manually entered or confirmed address | Supabase-authenticated citizen |
| GET | `/citizens/electoral-details` | Return backend-held authorized electoral details | Supabase-authenticated citizen |

External location services are off by default. When enabled, precise
coordinates are sent only to the explicitly configured provider after
consent. Provider failure leaves manual entry available; there is no automatic
third-party failover.

## Authentication and consent

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/auth/register` | Create a citizen profile after Supabase confirms the submitted email | Supabase-authenticated; citizen role forced server-side |
| POST | `/auth/confirm-email` | Sync a confirmed email to an existing citizen profile | Supabase-authenticated; email ownership verified by FastAPI |
| GET | `/auth/me` | Return current user's safe profile and database-managed role | Supabase-authenticated |
| POST | `/consents` | Record a policy-versioned biometric consent decision | Supabase-authenticated |
| DELETE | `/biometrics` | Withdraw consent and delete the user's templates | Supabase-authenticated |

Citizen sign-in and account creation use Supabase email/password authentication.
After email confirmation, the frontend sends the profile details and bearer
token to `/auth/register`. The email is required. The optional `mobile` field
accepts an Indian mobile number for contact. The password goes only to Supabase
Auth, which also manages session refresh and sign-out.

Configure Supabase Auth's Email provider and the confirmation link template.
Allow the application's `/register` and `/reset-password` redirect URLs.
Configure SMTP in Supabase to deliver confirmation and recovery emails to
users. FastAPI uses the project's publishable key and the caller's bearer
token to verify email ownership.

## Voter and biometric workflow

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/elections` | List elections visible to the current voter | Voter |
| GET | `/elections/{election_id}` | Get election and candidate information, excluding unpublished results | Eligible voter |
| POST | `/biometrics/enrollment` | Enroll after consent and quality checks | Voter + CSRF |
| POST | `/verification-sessions` | Begin election-scoped verification and obtain a challenge | Eligible voter + CSRF |
| POST | `/verification-sessions/{session_id}/face` | Submit a face sample for embedding-based match | Session owner |
| POST | `/verification-sessions/{session_id}/liveness` | Submit challenge evidence for temporal validation | Session owner |
| POST | `/verification-sessions/{session_id}/iris` | Submit sample for segmented iris-template comparison | Session owner |
| GET | `/verification-sessions/{session_id}` | Get safe progress and expiry information | Session owner |
| POST | `/elections/{election_id}/ballots` | Cast one confirmed selection | Verified eligible voter + CSRF |
| GET | `/receipts/{receipt_id}` | Confirm receipt validity without disclosing selection | Receipt holder |
| GET | `/elections/{election_id}/results` | Read published aggregate results | Authenticated |

Image transport limits, accepted formats, quality policy, and model availability
must be explicit when these endpoints are implemented. Raw images must not be
included in ordinary API responses or logs.

## Administration

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/admin/voters` | List registered citizen accounts | Administrator or election authority |
| POST | `/admin/electoral-roll` | Add a voter ID, name, and date of birth to the mock roll | Administrator or election authority |
| PATCH | `/admin/voters/{voter_id}` | Update account status or verify a matching active mock roll entry | Administrator or election authority |
| GET/POST | `/admin/elections` | List or create elections | Administrator |
| PATCH | `/admin/elections/{election_id}` | Update an election while state permits | Administrator |
| POST | `/admin/elections/{election_id}/close` | Close an open election | Administrator |
| POST | `/admin/elections/{election_id}/publish-results` | Publish closed-election results | Administrator |
| GET/POST | `/admin/elections/{election_id}/candidates` | List or manage candidates | Administrator |
| GET/PUT/DELETE | `/admin/elections/{election_id}/eligibility` | Manage eligible voters | Administrator |
| GET | `/admin/biometric-enrollments` | Review enrollment status, not raw templates | Administrator |

## Auditor and research

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/auditor/events` | Search safe audit events | Auditor |
| GET | `/auditor/integrity` | Read integrity and duplicate-attempt summaries | Auditor |
| GET | `/auditor/exports` | Export privacy-preserving audit data | Auditor |
| POST | `/research/experiments` | Create a documented experiment run | Researcher |
| POST | `/research/experiments/{experiment_id}/observations` | Add measured outcomes | Researcher |
| GET | `/research/experiments/{experiment_id}/metrics` | Calculate metrics from observations | Researcher |
| GET | `/research/experiments/{experiment_id}/export.csv` | Export measured experiment data | Researcher |

Research records should include protocol and model versions, collection
conditions, sample counts, and limitations. The API must not synthesize missing
observations or label estimates as measured outcomes.

## Vote privacy and database invariants

The ballot request may include the candidate selection, but responses and
receipts must not echo it. The authenticated voter ID is used to validate
eligibility and update `VotingStatus`; it must not be written to the ballot
record or logged beside the selection. Ballot insertion and status update are
one transaction protected against concurrent submissions. Database constraints
remain authoritative for one vote per election and voter.
