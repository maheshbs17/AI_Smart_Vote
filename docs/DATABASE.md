# Supabase Database and Storage

## Connection setup

FastAPI reads `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY` from
the server environment. The React app reads only `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`. Never expose the secret key or database
connection string to Vite. `.env.example` files contain placeholders only;
actual `.env` files are ignored by Git.

Use the Supabase dashboard's direct or pooler URI with TLS enabled. The
SQLAlchemy engine enables `pool_pre_ping`, a bounded connection pool, and
disables psycopg automatic prepared statements for compatibility with
transaction-pooler connections. Pool sizing must be tuned against the
project's connection limit. `DATABASE_URL` is required; absent configuration
causes readiness/database requests to fail with HTTP 503 rather than silently
using local PostgreSQL.

For Supabase Session Pooler with SQLAlchemy, use the `postgresql+psycopg://`
driver prefix and require TLS with `?sslmode=require`. Encode reserved
characters in the database password before placing it in a URI. Keep the
resulting URL only in the ignored root `.env`; do not put it in this example,
frontend configuration, logs, or chat.

### Credential rotation required

A database password was previously present in the supplied conversation and
the root `.env.example`; the example has been scrubbed to a placeholder. The
replacement password supplied for local verification is stored only in the
ignored root `.env`. Treat it as exposed and rotate it before shared deployment.
A legacy privileged API key was also disclosed; revoke it and do not reuse it.
FastAPI uses the project's publishable key for user-scoped Auth requests.

The project URL and publishable key are configured in ignored local
environment files. A read-only Supabase Auth health probe returned HTTP 200.
The public Auth settings report phone sign-in disabled and email sign-in
enabled; no account or confirmation email was created during this connection
check. SQLAlchemy connected to hosted PostgreSQL using `psycopg` with
`sslmode=require`, and `SELECT 1` returned successfully. Alembic reports
`20261201_0006` as the current head; `alembic check` detected no new upgrade
operations.

## Migration history

Alembic is the source of truth. Run from repository root after confirming the
project and backup:

```powershell
$env:PYTHONPATH = "backend"
python -m alembic -c backend\alembic.ini upgrade head
python -m alembic -c backend\alembic.ini current
python -m alembic -c backend\alembic.ini check
```

Current history:

- `20261201_0001`: initial mock-election schema.
- `20261201_0002`: enables RLS on existing application tables, revokes direct
  table grants from Supabase `anon` and `authenticated`, and creates private
  Storage buckets.
- `20261201_0003`: removes the prototype's local password hashes and
  cookie-auth session table. Downgrade intentionally stops because removed
  credentials cannot be safely reconstructed.
- `20261201_0004`: supports phone-only citizen profiles, optional contact
  email, unique mobile numbers, and explicit pending legacy-EPIC review.
- `20261201_0005`: creates normalized states, districts, sub-districts, cities,
  villages, localities, wards, Gram Panchayats, postal-code, and private
  citizen-address tables. It enables deny-by-default RLS and revokes direct
  browser table grants.
- `20261201_0006` (the single current head): adds the indexes declared by
  SQLAlchemy models that were missing from the preceding migrations.

The initial schema is **not** the complete requested production-style schema.
Separate role/permission, electoral roll, jurisdiction, nomination, lifecycle,
approval, notification, publication, and richer biometric/verification
entities remain to be designed and migrated. Do not mark them complete based
on the current tables.

## Access and RLS boundary

RLS is enabled on the existing application tables. The current policy posture
is intentionally deny-by-default: direct browser SQL access is revoked and
there are no permissive `anon`/`authenticated` table policies. Browser data
access must go through FastAPI. Bearer-token verification and database-backed
role loading are implemented; full object/jurisdiction authorization and its
test matrix remain pending.
Supabase owns `storage.objects`; the migration checks that its RLS is already
enabled instead of attempting to alter the managed table. A live read-only
inspection found RLS enabled and no object policies, so object rows are denied
by default. The migration does not revoke grants on this managed table.
Storage upload/download workflows remain disabled.

Citizens register and sign in through Supabase Auth with email and password.
FastAPI matches the confirmed email to the bearer token before creating the
profile. Phone numbers are optional contact information. The existing schema
allows a null mobile number and retains its uniqueness constraint for supplied
numbers.

In the Supabase dashboard:

1. Enable email Auth and confirmation. Set the application Site URL and allow
   its `/register` and `/reset-password` redirect URLs.
2. Include the confirmation link in the signup email template.
3. Configure custom SMTP in Authentication settings for delivery to users.
   Store the mail provider credentials in the Supabase dashboard.

The client disables the submit button while a request is pending. Supabase
enforces its own rate limits. Live confirmation and recovery delivery remain
unverified.

If signup shows a confirmation delivery error, check the failed signup in
the project's Auth logs. `email_address_not_authorized` means the project is
using the default mail service, which only delivers to addresses on the
Supabase organization team. To reach other users, enable custom SMTP in
Supabase. If custom SMTP is already enabled, use the Auth logs to check the
sender domain, credentials, and provider response.
[Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)

For Resend, verify the sending domain, use a sender address on that domain,
and enter `smtp.resend.com`, port `465`, username `resend`, and the Resend API
key as the SMTP password in Supabase.
[Resend setup guide](https://resend.com/docs/send-with-supabase-smtp)

This is not yet a complete per-role RLS implementation. The API's
`DATABASE_URL` database role may own tables or bypass RLS; RLS does not protect
against that role. Configure a separate least-privilege runtime database role
and review database grants/policies before any shared deployment. Never use
the Supabase secret key or a privileged database role as evidence that RLS is
effective. The current migrations do not provision or verify a restricted
runtime role.

Existing public-schema tables currently include `users`, `citizens`,
`electoral_roll_entries`, `constituencies`, `polling_stations`, `elections`,
`candidates`, `election_eligibility`, `biometric_consent_records`,
`biometric_templates`, `verification_sessions`, `secret_ballots`,
`vote_receipts`, `audit_events`, `security_incidents`,
`research_experiments`, and `research_measurements`.

The location migration creates an empty normalized directory. It does not
seed sample geography or claim to include the complete Local Government
Directory (LGD) or India Post PIN dataset. Load a versioned, verified official
source before presenting the cascading records as authoritative. Until then,
location lookup endpoints return available rows (possibly none), and the
registration form offers manual entry. Citizen addresses retain selected
reference IDs and address fields, but never latitude, longitude, or continuous
location history. GPS lookup is disabled by default. After explicit consent,
FastAPI can send coordinates to the explicitly configured, reviewed provider.
Geoapify is supported for reverse geocoding and static-map previews using a
server-only API key; the browser receives map-image bytes from FastAPI, not
the provider key or a direct provider URL. Alternatively, an approved
self-hosted HTTPS Nominatim-compatible reverse endpoint can be configured;
public `nominatim.openstreetmap.org` is rejected. Provider errors leave manual
entry available. No automatic provider failover sends coordinates to another
party without consent.

FastAPI exposes public non-personal lookup routes under `/api/v1/locations/`
(`states`, `districts`, `sub-districts`, `cities`, `villages`, `localities`,
`wards`, `gram-panchayats`, `postal-codes`, `provider-info`, `reverse-geocode`
and `map-preview`). The provider-info route reports only a provider display
name, privacy-notice URL, and whether server configuration is complete; it
never exposes credentials and does not probe third-party availability.
Reverse-geocode and map-preview enforce explicit sharing consent. Provider
limits and the address-only cache are process-local; use shared controls
before multi-worker deployment. The public Nominatim service is not used for
citizen coordinates because its policy asks clients not to submit personal
data. Private address writes use the
authenticated `/api/v1/citizens/address` route, and
`/api/v1/citizens/electoral-details` returns only backend-held records after
the profile is marked verified. Assembly/parliamentary constituency mappings
and authoritative station data remain incomplete in the current schema.

The ballot table has no voter foreign key. Do not expose candidate selections
through identity, eligibility, receipt, audit, or Realtime records.

## Storage buckets

Migration `20261201_0002` defines private buckets for citizen profile
photographs, candidate photographs, nomination documents, election documents,
audit reports, and research reports. It applies MIME allow-lists and per-file
size caps. No raw biometric image/template bucket exists.

Client object access is denied. Authorized upload/download APIs, malware
scanning, metadata/path ownership checks, retention/deletion, and short-lived
signed URL issuance have not yet been implemented. Do not put files in these
buckets until those controls are completed and tested.

The Supabase server secret is used only for server-side Auth user introspection
during citizen registration; it is not used by a Storage client or exposed to
the browser. The backend uses SQLAlchemy for database access and validates
Auth JWTs against Supabase's published JWKS; no Python Supabase SDK workflow
has been added.

## Validation and known blockers

Unit tests validate token claims and database-independent behavior. Alembic
history has one head, `20261201_0006`; the live database is at that revision
and `alembic check` reports no new operations. FastAPI readiness reports the
database connected and migrations current. Metadata inspection found RLS enabled on all 24 expected
application tables and zero direct `anon`/`authenticated` table grants. Six
private bucket definitions were present. These metadata checks do not test
cross-account policies: application tables intentionally have no client
policies, and there are no `storage.objects` policies. Per-role authorization,
Storage access, and cross-account tests remain pending. `/api/v1/health`
checks process liveness; `/api/v1/health/ready` checks the configured
PostgreSQL connection, requires the Alembic revision to match repository
heads, and logs connection/migration query failures server-side.
