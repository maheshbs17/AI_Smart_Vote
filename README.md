# AI Smart Vote

AI Smart Vote is an academic prototype for controlled institutional and mock
elections. It is not certified, authorized, or suitable for public elections.
Read [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/SECURITY.md](docs/SECURITY.md), and [docs/TASKS.md](docs/TASKS.md).

## Current integration status

The browser uses the Supabase JavaScript SDK for Auth and sends Supabase access
tokens to FastAPI. FastAPI verifies asymmetric JWT signatures against the
configured Supabase JWKS endpoint and enforces application roles from its
database. SQLAlchemy connects through `DATABASE_URL`; Alembic has one
versioned migration history. Existing application tables have RLS enabled,
direct `anon`/`authenticated` SQL grants revoked, and six private Storage
buckets are defined in a migration.

This is not a complete production integration. The current schema does not yet
include every entity listed in the product request; RLS currently denies direct
browser data access rather than implementing per-role, per-jurisdiction
policies; Storage upload and signed-URL services, MFA UI, and end-to-end
Supabase policy tests are pending. The browser project URL and publishable key
are configured in ignored local files; a read-only Supabase Auth health check
returned HTTP 200. The project currently reports phone authentication disabled and email
authentication enabled; no account was created. A read-only SQLAlchemy
connection check and Alembic migration check previously succeeded through
`20261201_0006`. A replacement server-only Auth secret is not configured, so
live email confirmation/profile registration has not been verified.
Role-specific RLS and Storage authorization remain incomplete. Ballot
submission remains limited to isolated synthetic test elections; no
independently reviewed public-election protocol exists.

## Requirements

- Node.js 22 LTS (Node 20.19+ is also supported by Vite 7).
- Python 3.13.
- A Supabase project with Auth enabled and a PostgreSQL connection string.
- Docker Desktop with Compose v2 only if using the container workflow.

## Configure Supabase

From the project root in PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item frontend\.env.example frontend\.env
```

Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `DATABASE_URL` in the root
`.env` for FastAPI and Compose. Set `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY` in `frontend\.env` for local Vite
development. The publishable key is intended for browser use;
**never put the Supabase secret/service-role key or a database password in
frontend configuration**. Configure Supabase Auth to use an asymmetric
`ES256` or `RS256` signing key. Keep phone authentication disabled for the
citizen flow. Enable the Email provider, set the minimum password length to
10 characters, and configure SMTP for email confirmation and password recovery.
Allow the application `/register` and `/reset-password` URLs in the Supabase
Auth redirect allow-list.

**Credential hygiene:** a database password and legacy privileged API key
were disclosed during setup and must be rotated before use. The root
`.env.example` has been scrubbed; never copy those exposed values into `.env`.
Use a rotated database password from secure local configuration. The browser
publishable-key value is public by design; do not put any database or server
secret in `frontend\.env`.
Allow `http://localhost:5173/register` and
`http://localhost:5173/reset-password` as local Auth redirect URLs.

Citizen registration and login use email and password. Supabase sends a
confirmation link, then FastAPI verifies the confirmed email before creating the
citizen profile. The phone number is optional contact information. An existing
account with a confirmed email can set a password through **Forgot password?**.
Accounts that only have a phone identity need authorized account assistance.

Use the same project's publishable key for Vite and FastAPI. The database
connection remains server-side. Use the Supabase Dashboard's **Connect** panel to copy the
project URL and a TLS-enabled Postgres connection string. A pooler connection
is supported; never copy a `service_role` or secret key into `frontend\.env`.

Residential location is not collected during citizen registration. Separate
authorized location workflows support manual entry and optional device GPS
with explicit consent. External location providers are disabled by default.
To enable Geoapify after privacy/legal review, add `GEOAPIFY_API_KEY` to the
root `.env`, set `LOCATION_PROVIDER=geoapify` and
`LOCATION_PROVIDER_APPROVED=true`, then restart FastAPI. The key stays on the
server. Geoapify's current free plan lists 3,000 credits/day, up to 5 requests
per second and no credit card; review the [current pricing](https://www.geoapify.com/pricing/)
before use. Its [privacy notice](https://www.geoapify.com/privacy-policy/)
says API requests include request body, headers, IP and timestamp, with
successful request data generally retained for up to 24 hours. Treat precise
GPS as personal data and do not enable this provider without an approved
privacy review and an informed user consent. Geoapify reverse geocoding and
static-map requests are proxied by FastAPI; the browser never receives the
provider key. Provider failures fall back to manual entry; no unconsented
second-provider failover occurs.

Alternatively set `LOCATION_PROVIDER=nominatim`,
`LOCATION_PROVIDER_APPROVED=true`, and an approved self-hosted HTTPS
`NOMINATIM_REVERSE_URL`. Public OSM Nominatim is blocked for citizen
coordinates. The map preview currently requires Geoapify; if it is not
configured, the form continues without a map.

GPS coordinates are not persisted. Migration `20261201_0005` creates the
normalized geographic reference tables and per-citizen address table, but it
does not populate official LGD or India Post records. Import and verify those
official datasets before relying on cascading reference selections; until
then, users can enter the address manually. See
[docs/API_INVENTORY.md](docs/API_INVENTORY.md) for provider review, privacy
limits, and test evidence.

Use the Supabase dashboard's direct or session-pooler connection string with
TLS (`sslmode=require`) and SQLAlchemy's `postgresql+psycopg://` driver
prefix. URL-encode reserved characters in the password. Use a restricted
database login for the API rather than assuming RLS protects operations made
by a table owner, `postgres`, or a service-role credential. See
[docs/DATABASE.md](docs/DATABASE.md) for the current limitations and
migration instructions.

## Run locally

Create and activate a Python environment, then install backend dependencies:

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Run migrations after reviewing the target Supabase project and backup plan:

```powershell
$env:PYTHONPATH = "backend"
python -m alembic -c backend\alembic.ini upgrade head
python -m alembic -c backend\alembic.ini current
python -m alembic -c backend\alembic.ini check
```

`current` must report the single migration head `20261201_0005`; `check`
compares SQLAlchemy metadata with the configured database. These commands
have not been run against a hosted project because this workspace has no
Supabase credentials. Review the migration SQL and take a database backup
before applying changes to any shared project.

Synthetic database fixtures belong to `database/seed/`; seed them only
after configuring synthetic Supabase Auth UUIDs:

```powershell
$env:PYTHONPATH = "backend"
python database\seed\seed_synthetic.py
```

Start the API from the project root:

```powershell
$env:PYTHONPATH = "backend"
python -m uvicorn app.main:app --app-dir backend --reload
```

In another terminal:

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev
```

The local frontend is at `http://localhost:5173`; FastAPI is at
`http://localhost:8000` and API docs are at `http://localhost:8000/docs`.
Vite proxies `/api` to `http://127.0.0.1:8000`; set `API_PROXY_TARGET` to
override it. `/api/v1/health` is process liveness.
`/api/v1/health/ready` checks PostgreSQL connectivity and returns HTTP 503 with
a logged diagnostic when the database is unavailable or unconfigured.

## Enrollment and mock electoral-roll review

In Vite development, sign in as the demo Citizen to practice camera setup,
face capture, and iris capture. The browser discards practice frames after
capture. The demo Election Authority can add and review sample citizens under
Electoral Roll. Sample records reset when leaving the page.

Live enrollment requires a registered citizen, recorded consent, and a
`TEMPLATE_ENCRYPTION_KEY` in the ignored backend environment. Keep the same
key while any templates encrypted with it remain in the database.

- **Face enrollment** uses an ArcFace-compatible ONNX model with a 112 × 112
  RGB input and a 512-value output. Set `FACE_MODEL_PATH` and
  `FACE_DETECTOR_MODEL_PATH` to the locally installed weights. The local setup
  used InsightFace `buffalo_sc` / `w600k_mbf.onnx` for noncommercial research
  and OpenCV Zoo YuNet `face_detection_yunet_2023mar.onnx` under MIT.
  [InsightFace model license](https://github.com/deepinsight/insightface/blob/master/python-package/docs/model_zoo.md)
  [YuNet license](https://github.com/opencv/opencv_zoo/blob/main/models/face_detection_yunet/LICENSE)
- **Iris enrollment** needs a compatible Open-IRIS installation in a separate
  Python environment, its default two-filter pipeline YAML and model assets,
  and an infrared camera that captures a close-up of the right eye. Set
  `IRIS_PYTHON_PATH` to that environment’s interpreter and `IRIS_MODEL_PATH`
  to the pipeline YAML. The worker runs offline. The current workspace has
  not validated an infrared capture with this runtime.
  [Open-IRIS installation and license](https://github.com/worldcoin/open-iris)

Authorized officials can add approved institutional mock roll entries. To
verify a registered citizen, the profile’s voter ID, name, and date of birth
must match an active roll entry. This review records electoral-roll status.
Biometric consent and election-specific eligibility have their own controls.

## Run with Docker Compose

Populate both environment files as described above, then:

```powershell
docker compose up --build
```

Compose runs the API, frontend, and Redis. PostgreSQL is external and must be
the configured Supabase project; this Compose file does not create a local
PostgreSQL database.

## Tests

```powershell
$env:PYTHONPATH = "backend"
python -m pytest backend\tests -q
npm --prefix frontend test
npm --prefix frontend run build
```

Backend JWT tests use synthetic signing keys and users. They do not connect to
a Supabase project. Current test and environment evidence is in
[docs/TASKS.md](docs/TASKS.md).

## Limitations

No government integration, biometric model availability, public-election
certification, or end-to-end ballot secrecy is claimed. No blockchain is used.
Keep real secrets, citizen data, and biometric data out of source control and
test fixtures. Use synthetic citizen identities only in isolated development
projects.
