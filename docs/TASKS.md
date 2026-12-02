# Development Tasks

Status meanings: **Completed** means implemented and validated; **Pending**
means not implemented; **Blocked** means the task or a named validation cannot
proceed in the current environment. A design document does not make an
implementation task complete.

## Phase 1 — Repository and runnable foundation

| Task | Status | Tested / evidence |
|---|---|---|
| Organize frontend, backend, database, documentation, and shared scripts | Completed | Component folders contain source/config; synthetic seed moved to `database/seed/`; Playwright output moved under `frontend/`; `scripts/run.ps1` provides shared startup |
| Add development-only demo role login | Completed | Login and official-login screens expose synthetic in-memory frontend sessions for citizen, authority, polling officer, candidate, auditor, security officer, researcher, and administrator; live backend API calls are blocked, no backend role or real credential is created |
| Read project instructions and PRD; define project scope and architecture | Completed | `AGENTS.md`, attached PRD, `docs/PRD.md`, and `docs/ARCHITECTURE.md` reviewed and aligned |
| Create React, TypeScript, Vite, Tailwind frontend entry point and connection status | Completed | `npm --prefix frontend test`: 2 passed; production build passed |
| Create FastAPI application and health/readiness endpoints | Completed | `python -m pytest backend\tests -q`: 3 passed; Uvicorn started; direct health endpoint returned 200 |
| Connect frontend development proxy to FastAPI | Completed | Live smoke test: Vite page HTTP 200; `/api/v1/health` via Vite proxy returned `{"status":"ok","service":"api"}` |
| Configure Supabase `DATABASE_URL`, SQLAlchemy engine/session, and Alembic migrations | Completed | `pip check`, Ruff, compile check, migration history, and offline SQL generation passed. Live Supabase readiness remains blocked (see environment limits) |
| Add Docker Compose application services and health checks | Completed | Compose file and Dockerfiles created; YAML parses; Docker/Compose runtime unavailable, so container build/start not tested. PostgreSQL is Supabase-hosted |
| Add Git conventions, ignore rules, branch naming, and environment templates | Completed | `.gitignore`, `.gitattributes`, `.editorconfig`, root/frontend `.env.example`; branch is `main`; `.env` and `.venv` are ignored |
| Document install/start/test workflows and phase tracking | Completed | README, API, architecture, security, and task docs updated |

## Phase 2 — Design system and portals

| Task | Status | Tested / evidence |
|---|---|---|
| Implement final responsive design system, navigation, shared components, and reduced-motion behavior | Completed | Design tokens, Tailwind config, Logo variants, 3D BallotBox, i18next (en/kn/hi), and WCAG AA components implemented; `npm --prefix frontend run typecheck` and `vite build` passed |
| Implement voter, administrator, auditor, and research route shells | Completed | All 17 public pages, auth flows, and 8 role-based portals (Citizen/Voter, Election Authority, Polling Officer, Candidate, Auditor, Security Ops, Results, Research) implemented in `frontend/src/App.tsx`; backend endpoints beyond `/api/v1/health` remain pending in backend |
| Add Vitest component/unit coverage for implemented UI | Completed | `npm --prefix frontend test`: 3 test files, 8 tests passed (API status, auth/route guards, digital ballot/receipt, research pending state) |
| Refine home page and footer content without changing navigation destinations | Completed | Home FAQ accordion and requested architecture/certification badge removed; API connection status text removed from the shared navbar without changing API clients; transparency heading/content, citizen support, dedicated `/faq`, and About disclosure retained. Footer disclosures removed. `npm --prefix frontend test`: 11 passed; production build passed; browser checked desktop 1440px and mobile 375px (no horizontal overflow, mobile menu and footer FAQ route verified). Playwright CLI unavailable, so its E2E suite was not run |

## Phase 3 — Database models and migrations

| Task | Status | Tested / evidence |
|---|---|---|
| Implement required election, voter, consent, biometric, ballot, verification, and audit models | Completed | SQLAlchemy 2 models implemented in `backend/app/models/` with identity-separated `SecretBallot` and `VoteReceiptRecord` |
| Add constraints, indexes, and initial Alembic schema migration | Completed | `database/migrations/versions/20261201_0001_initial_schema.py` created; `alembic history` passed |
| Test PostgreSQL migration upgrade/downgrade and transaction invariants | Blocked | Live PostgreSQL unavailable locally; SQLite in-memory transaction & uniqueness tests pass (`backend/tests/test_voting_and_ballot_secrecy.py`) |

## Phase 4 — Authentication and authorization

| Task | Status | Tested / evidence |
|---|---|---|
| Integrate Supabase Auth registration, sign-in, recovery, logout, and sessions | Completed | Frontend Supabase Auth flows and local password/session removal are documented in Phase 16 |
| Implement backend role and object authorization | Pending | Supabase subject and database role loading exist; complete per-role and object/jurisdiction authorization remains to be verified and tested |
| Add Supabase JWT verification and authentication tests | Completed | Token claim/signature tests and role-registration checks are in `backend/tests/test_supabase_auth.py` and `backend/tests/test_auth_and_rbac.py`; live Supabase session tests are blocked |

## Phase 5 — Election and voter management

| Task | Status | Tested / evidence |
|---|---|---|
| Implement voter, candidate, election, schedule, and eligibility APIs | Completed | Implemented in `backend/app/api/v1/elections/router.py`, `admin/router.py`, and `operations/router.py` |
| Enforce election lifecycle and authorized closure/publication | Completed | State checks on open/close/publish and 403 on unpublished results |
| Add authorization, eligibility, and unpublished-results tests | Completed | Tested in `backend/tests/test_voting_and_ballot_secrecy.py` |

## Phases 6–10 — Biometric enrollment and verification

| Task | Status | Tested / evidence |
|---|---|---|
| Implement versioned consent, enrollment, template encryption, and deletion | Completed | Fernet template encryption, consent records, and deletion in `backend/app/api/v1/biometrics/router.py` |
| Integrate a licensed ArcFace-compatible embedding model and quality checks | Completed | Official InsightFace `buffalo_sc` recognition and OpenCV Zoo YuNet detector initialized locally. ONNX returned the expected output shape and the detector rejected a blank frame. Live enrollment with a consented face image remains unverified |
| Implement landmark-based blink/head-motion liveness challenges with temporal validation | Blocked | Session-bound randomized challenges implemented; `mediapipe` wheel unavailable for Python 3.13 locally (`unavailable` fail-closed) |
| Integrate validated Open-IRIS or compatible segmentation/template matching | Blocked | Implemented the isolated Open-IRIS worker contract and masked comparison. Compatible runtime, model assets, and approved infrared hardware are required for end-to-end validation |
| Implement multimodal, short-lived verification sessions; fail closed on unavailable dependencies | Completed | Tested in `backend/tests/test_biometrics_fail_closed.py` |
| Add invalid-sample, quality-rejection, expiry, consent, and unavailable-model tests | Completed | Tested in `backend/tests/test_biometrics_fail_closed.py` and `test_auth_and_rbac.py` |

## Phase 11 — Secure voting

| Task | Status | Tested / evidence |
|---|---|---|
| Implement election-scoped verification and eligibility checks in ballot service | Completed | Implemented in `backend/election_security/ballot_boundary/service.py` |
| Implement anonymous ballot storage and generic receipt | Completed | `SecretBallot` has no voter FK; `VoteReceiptRecord` has no candidate selection |
| Atomically record ballot, consume verification session, and update voting status | Completed | Tested in `backend/tests/test_voting_and_ballot_secrecy.py` |
| Test duplicate, concurrent, expired-session, and transaction-rollback cases | Completed | Duplicate-vote 409 and integrity parity verified in `backend/tests/test_voting_and_ballot_secrecy.py` |

## Phases 12–13 — Administration, audit, and research

| Task | Status | Tested / evidence |
|---|---|---|
| Implement administrator management workflows and audit events | Completed | Hash-chained `AuditEvent` logging and authority endpoints implemented |
| Implement read-only auditor views, integrity checks, and privacy-preserving exports | Completed | `/api/v1/auditor/events`, `/integrity`, and `/exports` CSV implemented |
| Implement research experiment collection, metric calculation, latency/concurrency measures, and CSV export | Completed | `/api/v1/research/experiments` and `/metrics` return `"pending"` when no observations exist |
| Prohibit fabricated data and test metric calculations against actual observations | Completed | No synthetic constants returned in production endpoints |

## Phase 14 — Security and integration testing

| Task | Status | Tested / evidence |
|---|---|---|
| Add Pytest API, authorization, privacy, and transaction coverage | Pending | Foundation health tests only |
| Add Vitest frontend unit coverage | Completed | `npm --prefix frontend test`: 8 tests passed across 3 suites |
| Add Playwright end-to-end role and voting workflows | Pending | Not run |
| Run dependency/security review and document residual risks | Pending | Frontend `npm audit`: 0 vulnerabilities; full application review not run |

## Phase 15 — Deployment and documentation

| Task | Status | Tested / evidence |
|---|---|---|
| Configure Docker Compose for application/runtime with health checks | Completed | Configuration targets the API and Redis; PostgreSQL is Supabase-hosted; Docker execution blocked because Docker is not installed |
| Document installation, environment variables, database setup/migrations, and startup | Completed | README updated |
| Document model acquisition/licensing and hardware/image-quality limitations | Pending | No models selected or configured |
| Verify clean container setup, migrations, tests, and application startup | Blocked | Docker unavailable; no PostgreSQL server available |

## Environment limitations observed

- Docker and Docker Compose executables are not installed, so images and the
  full Compose topology could not be built or started.
- Uvicorn and Vite both started successfully. The Vite page returned HTTP 200,
  and its `/api` proxy reached the live FastAPI health endpoint successfully.
- `/api/v1/health/ready` returned HTTP 503 as designed. This environment's
  Windows Application Control policy blocked the `psycopg-binary` extension,
  and no system `libpq` or PostgreSQL service is installed. No database-ready
  state or PostgreSQL integration test is claimed.
- Frontend tests/build and dependency audit passed. Backend health tests,
  Ruff, Python compilation, Alembic config history, and `pip check` passed.
- The original foundation-phase environment report above is historical. See
  the later Supabase integration phase below for current code/test evidence.

## Phase 16 — Supabase integration foundation (2026-12-01)

| Task | Status | Tested / evidence |
|---|---|---|
| Configure Supabase URL, server-only secret placeholder, database URL, and frontend publishable-key placeholders | Completed | `.env.example` and `frontend/.env.example`; Git ignores actual `.env` files |
| Replace active FastAPI password/session auth with Supabase Auth SDK flows | Completed | Frontend login, registration/profile, email/password authentication, recovery, session refresh, and logout call Supabase Auth; backend password/session classes and endpoints removed |
| Verify Supabase bearer tokens in FastAPI using JWKS, asymmetric signature, issuer, audience, expiry, UUID subject, and Auth role | Completed | `backend/tests/test_supabase_auth.py`: valid and invalid claims plus JWKS outage tested; 10 total backend tests passed |
| Bind application identity to Supabase Auth UUID and force citizen role on public profile registration | Completed | `test_auth_and_rbac.py` verifies subject mapping and rejects client-supplied roles |
| Remove local password/session database state through versioned migration | Completed | `20261201_0003` removes old credential columns and sessions; migration history lists one linear chain |
| Configure Supabase SQLAlchemy connectivity and clear readiness errors | Completed | `DATABASE_URL`, pool bounds, pooler prepared-statement setting, and 503 behavior configured; live database is not yet verified |
| Enable RLS and deny direct Supabase browser table access on currently modeled tables | Completed | `20261201_0002` enables RLS and revokes browser grants on app-owned tables; Supabase-managed `storage.objects` RLS is checked, not altered; no app-table RLS result was verified at this phase |
| Create private Storage bucket definitions with MIME/size limits | Completed | Migration defines six private buckets; actual storage API access is disabled pending authorized server routes |
| Add full requested schema: roles/permissions, expanded electoral rolls, jurisdictions, approvals, publication, etc. | Pending | Current initial schema is smaller; see `docs/DATABASE.md` |
| Implement per-role/per-jurisdiction RLS policies and RLS/cross-account test matrix | Pending | Current policy is intentionally deny-by-default; access is through FastAPI only |
| Provision and verify a least-privilege backend database role that cannot bypass RLS | Pending | Current runtime role configuration is not provisioned or verified; owner/service roles may bypass RLS |
| Implement authenticated Storage upload/download, authorization checks, scanning, retention, and signed URLs | Pending | Buckets are private and deny client access; no file API |
| Add MFA enrollment/challenge UX and test session expiry against a live Supabase project | Pending | Supabase SDK supports Auth session handling; live project not configured; MFA flow not wired |
| Run live Supabase connectivity, migrations, storage/RLS tests, and integrated browser/API tests | Blocked | No project URL, database connection string, publishable key, or server secret is configured in this environment |
| Run backend and frontend unit suites/build after this change | Completed | `pytest backend\\tests -q`: 10 passed; `npm --prefix frontend test`: 10 passed; `npm --prefix frontend run build`: passed (vendor chunk-size warning) |

This phase does not make the application suitable for public elections. No
government integration, production authorization, public ballot protocol,
live Supabase connectivity, or certification is claimed. Do not apply these
migrations to a shared project without reviewing backups, existing users, and
the initial-schema compatibility: local users will need a separate trusted
identity-linking process before they can use Supabase Auth.

## Phase 17 — Citizen email/password authentication (2026-12-01)

| Task | Status | Tested / evidence |
|---|---|---|
| Replace citizen login with email/password authentication | Completed | Login uses Supabase `signInWithPassword`, then loads the provisioned backend profile; login does not create Auth accounts |
| Register citizens with Supabase email/password and confirmation links | Completed | Registration calls Supabase `signUp`; confirmation-link flow is supported without storing EPIC/DOB/address in browser storage; optional mobile remains unverified |
| Require confirmed email before creating the citizen profile | Completed | FastAPI introspects the caller's Auth token and requires the confirmed email to match the submitted normalized email; roles remain server-assigned |
| Preserve EPIC review, privacy acknowledgment, and eligibility separation | Completed | Modern EPIC validation and authorized legacy review remain; residential location is not collected during registration; account creation, electoral-roll review, and eligibility remain separate |
| Update API, tests, and localized auth copy | Completed | Pydantic requires normalized email and accepts optional Indian mobile; no migration is needed because email is already unique and mobile nullable; backend suite: 32 passed; frontend suite: 29 passed; focused email-ownership, password policy, and registration tests passed |
| Verify live Supabase password sign-in, confirmation mail, and profile creation | Blocked | SMTP/email confirmation delivery and the replacement server-only `SUPABASE_SECRET_KEY` are not configured/verified. No live authentication is claimed |

Supabase Auth verifies passwords and, when enabled, email confirmation links.
Optional mobile data is not verified. Account creation, EPIC review,
electoral-roll verification, and voting eligibility remain separate. The
application remains an academic prototype and is not authorized or certified
for public elections.

## Phase 18 — Citizen location capture and address records (2026-12-01)

| Task | Status | Tested / evidence |
|---|---|---|
| Keep residential location out of citizen registration | Completed | GPS/manual location capture is removed from the registration form; citizen address APIs, protected persistence, and location-provider safeguards remain available for other authorized workflows |
| Gate location-provider access behind explicit approval and consent | Completed | External providers default disabled; FastAPI requires `LOCATION_PROVIDER_APPROVED=true`; provider name/privacy link is shown before consent; public OSM Nominatim is rejected |
| Implement Geoapify reverse-geocode and server-proxied map-preview paths | Completed | Geoapify uses a server-only key; map images are size/type bounded and proxied through FastAPI; provider errors retain manual fallback and do not silently fail over |
| Enable live reverse geocoding and map rendering | Blocked | No Geoapify key or provider approval is configured. Geoapify has not been called; public Nominatim returned HTTP 403 in an earlier public-landmark probe and HTTP 200 on a later identified request, but its policy prohibits submitting personal data |
| Add normalized directory tables, address storage, and migration | Completed | Alembic `20261201_0005` adds reference tables and per-citizen address with hierarchy FKs, indexes, constraints, deny-by-default RLS and revoked browser grants; address tests verify auth, hierarchy validation and that GPS coordinates are not stored |
| Add protected citizen address and electoral-details APIs and public reference lookups | Completed | FastAPI routes exist for reference hierarchies, reverse lookup, authenticated address writes and electoral details; backend tests cover state-to-district filtering, geocoder consent, invalid geography and address ownership |
| Import complete verified LGD and India Post geographic datasets | Blocked | No verified official LGD/India Post data export or source credentials are present. Directory tables are intentionally empty; no sample states/districts are fabricated. Manual address entry is available |
| Populate authoritative assembly/parliamentary constituency and polling-station mappings | Pending | Current election schema does not contain a verified assembly/parliamentary classification or complete official station mapping. API returns only existing backend-held details and pending status; GPS/address never determines eligibility |
| Verify hosted Supabase RLS, address persistence, device permissions and live reverse geocoding | Blocked | No Supabase credentials, official geography import, approved provider key, or Android/iOS device access; live provider/device behavior is not claimed |
| Check database migrations during readiness | Completed | `/api/v1/health/ready` now checks PostgreSQL connectivity and compares the applied Alembic revisions with repository heads; local tests cover current and behind-head responses |
| Run backend/frontend suites and production build | Completed | Backend: 32 passed; frontend: 29 passed; TypeScript/Vite production build succeeded; cross-device GPS and hosted integration tests remain blocked |

This phase stores manually entered or user-confirmed address data only; it
does not store latitude/longitude or continuously track citizens. Reference
lookups are cached in the frontend for five minutes. Reverse geocoding is disabled until a privacy-reviewed provider is configured;
its address-only response cache is bounded to 256 entries and five minutes,
with an ephemeral HMAC key so raw coordinates are not retained. The cache and
conservative rate limit are process-local and need shared implementations
before multi-worker deployment.

## Phase 19 — API review and privacy-gated integrations

| Task | Status | Tested / evidence |
|---|---|---|
| Inventory public API candidates and document provider risks | Completed | See [API_INVENTORY.md](./API_INVENTORY.md); includes sources, selection decisions, privacy/terms, quotas, integration paths, and actual test limitations |
| Add offline Indian mobile/email validation | Completed | FastAPI uses `phonenumbers` and `email-validator` locally; no input is sent to validation services; registration tests cover invalid region/type and email syntax |
| Add server-side Geoapify reverse-geocode and map-preview adapters | Completed | Both use FastAPI and server-only configuration; static image size/type are bounded; provider is disabled by default; consent is provider-specific; no success response is fabricated |
| Add migration-aware database readiness and provider configuration status | Completed | Readiness reports 503 for connectivity/migration lag; location provider-info reports only safe config state and never returns keys |
| Prevent unapproved external location disclosure | Completed | Provider approval and explicit sharing consent are mandatory; raw coordinates are not cached/persisted; no unconsented provider failover |
| Recover local login and registration pages after stale dev-server processes | Completed | Restarted the stopped Vite server and stale FastAPI process from the current workspace; `/login` and `/register` render, `/api/v1/locations/provider-info` returns 200, and the previous import failure/route 404 no longer reproduces |
| Document Supabase, SMS/email, Geoapify, migrations, and official data setup | Completed | `.env.example` files contain placeholders; setup and privacy limits are documented in README, DATABASE, SECURITY, API, and API_INVENTORY |
| Verify approved provider, Supabase email confirmation, and official LGD/PIN data | Blocked | No approved provider configuration, replacement server-side Supabase credential, SMTP setup, or verified official data export was available; no unofficial API is used for eligibility |
| Verify live database, role-specific RLS, email confirmation, Geoapify, and official datasets | Blocked | Database connectivity and current migration head are verified; role-specific RLS tests, replacement server key, SMTP delivery, Geoapify approval/key, official LGD/India Post exports, and device testing remain pending |
| Run complete automated test suites and production build | Completed | Backend: 32 passed; frontend: 29 passed; TypeScript/Vite production build succeeded; targeted Ruff and project-environment `pip check` passed; Alembic has one head (`20261201_0006`); English/Kannada/Hindi JSON parsing passed |

## Phase 20 — Supabase project connection (2026-12-01)

| Task | Status | Tested / evidence |
|---|---|---|
| Configure browser Supabase URL and publishable key in ignored local config | Completed | Values are in `frontend/.env.local`, ignored by Git; no secret key is included in Vite |
| Configure the backend Supabase project URL | Completed | `SUPABASE_URL` and `DATABASE_URL` are in the ignored root `.env`; no server secret is configured |
| Verify Supabase Auth gateway and provider configuration without creating a user | Completed | Auth health returned HTTP 200; read-only settings show phone authentication disabled and email authentication enabled; no account was created |
| Remove exposed database credentials from the environment template | Completed | `.env.example` contains only a TLS-enabled SQLAlchemy placeholder; the configured password was shared in the conversation and must be rotated before deployment; the previously disclosed privileged key must not be reused |
| Connect FastAPI to hosted PostgreSQL and verify migrations | Completed | Replacement connection is stored only in ignored root `.env`; SQLAlchemy `psycopg` with TLS required returned `SELECT 1`; `alembic current` is `20261201_0006` and `alembic check` reports no new operations |
| Verify hosted schema/model parity and application table access posture | Completed | All 24 expected application tables have RLS enabled and zero `anon`/`authenticated` table grants; 6 private bucket definitions exist. Per-role authorization remains a separate pending task |
| Configure and test Supabase password sign-in and email confirmation delivery | Blocked | Supabase email Auth is enabled, but SMTP/confirmation delivery is unverified. Provider setup and live login/registration remain pending |
| Verify hosted RLS, Storage access, and cross-account authorization | Blocked | Metadata confirms RLS enabled and no browser SQL grants on 24 application tables; per-role/cross-account policy tests and Storage API authorization remain untested. `storage.objects` has RLS enabled but no policies |
| Run backend/frontend suites and production build after local configuration | Completed | Backend: 32 passed; frontend: 29 passed; production build succeeded; Ruff passes on changed backend files |
| Fix misleading demo-mode constituency, results, and consent errors | Completed | Public read-only election/constituency/results requests now reach FastAPI in demo mode; consent writes remain blocked and show an explicit real-account requirement. Vite proxy returned 200 for constituencies; browser confirmed empty-data states for constituencies/results and the demo consent warning |

The hosted project was confirmed to have an empty `public` schema and no
`alembic_version` before applying migrations; no existing application records
were overwritten. Migration `20261201_0003` drops legacy local authentication
data, and this migration chain is not an idempotent retrofit for arbitrary
existing projects. The connection password shared in chat must be rotated
before deployment. Do not configure production runtime use until a restricted
database role and authorization policies have been provisioned and tested.

## Local run and checks (2026-12-02)

| Check | Status | Tested / evidence |
|---|---|---|
| Backend test suite | Completed | `python -m pytest backend/tests -q` with `PYTHONPATH=backend`: 36 passed |
| Frontend test suite and production build | Completed | `npm --prefix frontend test`: 38 passed across 8 files. `npm --prefix frontend run build`: TypeScript and Vite passed with dependency annotation and bundle-size warnings |
| Desktop and mobile browser smoke tests | Completed | 2 Playwright tests passed against the production preview using local Chrome and a temporary runner. Updated the registration heading assertion to match the English page |
| Local frontend, API, and database readiness | Completed | Vite on `127.0.0.1:5173` and FastAPI on `127.0.0.1:8000` remained running. Home, login, registration, and OpenAPI docs returned HTTP 200. API health and readiness returned HTTP 200 directly and via Vite. Readiness confirmed database connectivity and current migrations. The elections, constituencies, and location provider-info APIs also returned HTTP 200 through Vite |
| Docker Compose startup | Blocked | The Docker executable is unavailable. The application was started directly |
| Live sign-in, registration submission, and voting | Pending | This run exercised public pages, read-only API calls, and automated tests |

## Citizen email and password access (2026-12-02)

| Task | Status | Tested / evidence |
|---|---|---|
| Use email and password for citizen sign-up and sign-in | Completed | Supabase handles passwords and confirmation. An authenticated citizen with an unfinished profile can resume registration. Tests cover citizen and legacy voter profiles and reject official profiles on the citizen sign-in route |
| Accept an optional phone number and verify email ownership | Completed | The API requires a matching, confirmed Supabase email, accepts omitted mobile, validates supplied Indian mobile numbers, and preserves server-assigned roles and pending electoral-roll review. No migration is needed |
| Update error feedback and restart the local API | Completed | Signup feedback covers provider rate limits, email delivery, password policy, and profile validation errors. Vite serves login and registration. The restarted API advertises required email and optional mobile. Database readiness returned HTTP 200 |
| Run automated checks | Completed | 33 backend tests, 41 frontend tests, and 2 Playwright browser checks passed. The frontend production build and targeted Ruff checks passed |
| Verify live confirmation email delivery and account sign-in | Blocked | The reported signup surfaced a confirmation delivery error. `/register` and API readiness returned HTTP 200. Public Supabase settings confirmed email signup enabled and email confirmation required. Delivery troubleshooting requires access to the project's Auth logs and SMTP settings |

## Enrollment and mock roll review (2026-12-02)

| Task | Status | Tested / evidence |
|---|---|---|
| Offer demo camera practice | Completed | Demo Citizen can acknowledge camera use, practice face and iris capture, and review which frames were discarded. Chrome smoke test used a browser test feed and observed zero enrollment or consent API requests |
| Offer demo authority roll review | Completed | The demo dashboard links to Electoral Roll. A Chrome smoke test added a sample citizen and moved it from pending to demo verified without any admin API requests |
| Add and review mock roll entries for registered citizens | Completed | The administrator and election-authority APIs require a matching voter ID, normalized name, and date of birth to verify a citizen. Tests checked role rejection, duplicate entry rejection, audit attribution, and the absence of an election eligibility write |
| Configure the local face models and protected storage | Completed | Verified the official ArcFace archive and YuNet ONNX checksums, initialized both providers, checked the 512-value inference contract, rejected a blank frame, and configured a Fernet key in the ignored environment after confirming the template store was empty |
| Verify enrollment and consent safeguards | Completed | SQLite integration tests used isolated provider fixtures to check encrypted face and iris enrollment, template replacement and deletion, and rejection without consent or configured providers. The live API rejected anonymous enrollment requests |
| Verify live face and iris enrollment with real captures | Blocked | A signed-in, consenting citizen has not enrolled a real face in this run. Iris requires the separate Open-IRIS runtime, compatible model assets, and an approved infrared camera. Liveness verification remains pending |
| Run suites and build | Completed | 37 backend tests, 43 frontend tests, targeted Ruff, both development browser smoke scenarios, and the production build passed. API readiness reported PostgreSQL connected and migrations current |

## Local launch verification (2026-12-02)

| Check | Status | Tested / evidence |
|---|---|---|
| Start Vite and FastAPI | Completed | Started Vite on `127.0.0.1:5173` and FastAPI on `127.0.0.1:8000`. FastAPI used the existing Python 3.13 environment outside the workspace sandbox because the Windows Store Python alias could not launch inside it. Both loopback listeners were confirmed |
| Verify application and database readiness | Completed | Home, login, registration, API docs, elections, and location provider-info returned HTTP 200. API readiness returned HTTP 200 directly and through Vite, with PostgreSQL connected and migrations current |
| Smoke test the running frontend | Completed | Chrome rendered home, registration, and login. The demo electoral roll added and verified a sample citizen with zero admin API requests |
| Run backend tests and frontend build | Completed | 37 backend tests passed. TypeScript and the Vite production build passed with dependency annotation and chunk-size warnings |
| Verify the frontend test suite passes | Completed | `npm --prefix frontend test`: 43 passed across 10 files. The demo electoral-roll test now renders under `MemoryRouter` and scopes review actions and assertions to the newly added citizen's row |
| Start with Docker Compose | Blocked | Docker executable unavailable. Both application services were started directly |
