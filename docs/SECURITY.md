# Security and Privacy

## Security posture

AI-Smart-Vote is an academic mock-election prototype, not a certified or
production public-election system. A security control is not considered
implemented merely because it appears in this document. Implementation and
verification status belongs in `TASKS.md`.

## Required controls

- **Authentication:** Citizens register and sign in with email and password
  through Supabase Auth. FastAPI verifies the confirmed email before creating
  the citizen profile. The phone number is optional contact information.
  The browser uses the Supabase publishable key and
  sends access tokens as bearer credentials. FastAPI verifies asymmetric JWT
  signatures against the configured project's JWKS and checks issuer,
  audience, expiry, UUID subject, and the `authenticated` role before loading
  the server-managed application role. Official accounts retain
  email/password authentication. Local FastAPI password hashes and cookie
  sessions have been removed.
- **Registration state:** email confirmation verifies control of the email
  address. Identity, EPIC validity, electoral-roll status, and voting
  eligibility require their own checks. Modern EPIC syntax is validated, but
  electoral-roll review stays pending. Legacy EPIC submissions are marked for
  authorized review and never become eligible by format or authentication
  alone.
- **Location privacy:** browser GPS is optional and requested only after an
  explicit user action. The user must separately consent before coordinates
  are sent to an operator-configured, privacy-reviewed HTTPS provider. The
  provider is named in the consent UI and its privacy notice is linked when
  available. Integrations are disabled by default; public OSM Nominatim and
  direct browser map hosts are rejected. Geoapify requests are proxied by
  FastAPI, and its API key is server-only. Geoapify's privacy notice states
  that request bodies, headers, IP addresses, and timestamps are retained,
  with successful request data generally held up to 24 hours; therefore it
  requires privacy/legal approval before use with precise citizen locations.
  Coordinates and device accuracy are not stored in PostgreSQL. Returned
  address data is editable; provider errors leave manual entry
  available and never trigger unconsented failover to a second provider.
  Neither that address nor a manually entered address establishes identity,
  electoral-roll status, or voting eligibility. Location
  directory reads expose only non-personal reference rows; citizen address
  writes require a citizen-authenticated FastAPI session and are stored per
  authenticated user.
- **Authorization:** backend role-based and object-level checks on every
  protected operation. Auditor routes are read-only. Administration and
  publication operations are separately authorized and audited.
- **Browser security:** API authentication uses bearer tokens rather than
  ambient cookies, so CSRF tokens are not used. Supabase JS persists sessions
  in browser storage by default; this increases the impact of XSS. A deployed
  app needs a strict Content Security Policy, output sanitization, restrictive
  CORS, and security headers. TLS is required outside local development.
- **Input handling:** schema validation, bounded request/body and image sizes,
  safe file decoding, parameterized database access, and non-sensitive error
  responses.
- **Abuse prevention:** rate limiting and monitoring for authentication,
  biometric capture, verification, enrollment, and vote submissions.
- **Database integrity:** foreign keys, uniqueness/check constraints, indexes,
  transactional ballot recording, concurrency-safe duplicate-vote prevention,
  and migration review.
- **Biometrics:** explicit informed consent, quality rejection, encryption of
  stored templates, restricted access, minimal retention, deletion on consent
  withdrawal, and no unnecessary raw-image storage.
- **Logging:** record security-relevant events with safe metadata, but never
  log passwords, session/CSRF tokens, raw biometric data, template vectors, or
  a candidate choice associated with a voter.
- **Secrets:** load secrets from environment configuration or a secret
  manager. Keep real secrets and model files out of source control and logs.
  `SUPABASE_SECRET_KEY` and `DATABASE_URL` are server-only. Never bundle them
  into Vite or return them in API responses.

## Supabase-specific controls and limitations

- Migrations enable RLS on current application tables and revoke direct
  `anon`/`authenticated` SQL grants. This is a deny-by-default browser policy,
  not the requested per-role and jurisdiction policy set; direct Supabase data
  reads/writes are not enabled for users.
- Migration `20261201_0005` applies the same deny-by-default posture to the
  normalized location and citizen-address tables. The API database role may
  bypass RLS as described above; do not treat the migration alone as proof of
  database-role isolation.
- FastAPI uses a SQLAlchemy `DATABASE_URL`. Table owners, `postgres`, and
  service roles can bypass RLS. The current migration does not provision a
  dedicated least-privilege runtime database role. Do not treat RLS as
  protecting operations executed by the API's privileged database account.
- Supabase owns `storage.objects`; its RLS was verified enabled and no object
  policies were present during the live metadata check. The migration does not
  alter this managed table. Private bucket definitions do not provide an
  application upload/download workflow; do not store sensitive files until
  authorized handlers and access policies have been reviewed and tested.
- Live confirmation and recovery email delivery with Supabase SMTP, RLS policy
  tests against hosted PostgreSQL, Storage authorization tests, and key
  rotation procedures remain pending.
- Location-provider rate limiting and address-only caching are in-memory and
  per API process; they are not distributed. Configure only a reviewed
  provider, and add shared throttling/caching before multi-worker deployment.
  Public OSM geocoder and direct browser map hosts are blocked for citizen
  coordinates.

## Ballot secrecy and voting integrity

Keep identity/eligibility records separate from ballot records. The ballot
stores its election and selection, while `VotingStatus` stores the
voter/election uniqueness and whether the voter has voted. Do not link a ballot
to a voter or put selections in audit events, user-facing receipts, telemetry,
or application logs.

The vote service must validate eligibility, election state, verification
session ownership/expiry/consumption, and candidate membership at submission.
Ballot insertion, status transition, and verification-session consumption
must commit atomically. Use a unique database constraint and row locking or
equivalent isolation to handle simultaneous requests. Roll back on any failure.

Do not return live standings. Only publish aggregated results after election
closure through a separately authorized operation. Generic receipts must not
encode the voter's selection.

## Biometric data handling

- Capture and process data only for a clear, disclosed purpose and recorded
  consent.
- Avoid retaining source images; if a documented experiment requires retention,
  require specific consent, retention limits, access controls, and deletion
  workflows.
- Encrypt persistent templates using a maintained cryptographic library and
  externally managed keys. Never invent cryptography or store keys in the
  database alongside ciphertext.
- Restrict templates to the minimum services and users that need them; do not
  expose them in administrative APIs.
- Store model/provider/version and threshold metadata needed for reproducible
  evaluation, not sensitive sample data in general audit records.
- Fail closed when required models, camera quality, or biometric dependencies
  are unavailable. Do not simulate a successful match.

## Residual risks and limitations

- A compromised administrator or database operator may alter election
  configuration, eligibility, or publication state. Separation of duties,
  tamper-evident external logging, and independent verification are not
  substitutes for a certified election design.
- Supabase account compromise, browser XSS, project configuration errors, and
  a database role that bypasses RLS can expose or alter application records.
  Hosted connectivity and schema setup have been tested, but the project has
  not received independent security review or role-specific authorization
  testing.
- Logical separation of identity and ballots reduces direct linkage but does
  not prove ballot secrecy against timing, infrastructure, backup, or privileged
  access correlation.
- Face/iris systems can have demographic performance disparities, false
  accepts/rejects, sensor and environmental sensitivity, and model/license
  constraints. Report measured performance by relevant cohorts only with
  ethically collected, adequate samples.
- Software liveness challenges are vulnerable to presentation attacks and do
  not constitute certified presentation-attack detection.
- Voters may be coerced or observed while voting; the application cannot
  guarantee a private voting environment.
- Malware on a voter's device, network interception without TLS, compromised
  model artifacts, denial of service, and insecure deployment configurations
  remain threats.
- An anonymous ballot design makes voter-to-ballot dispute resolution and
  independent end-to-end verification more difficult. Do not claim stronger
  guarantees than the implementation demonstrates.

## Review checklist for releases

- Confirm migrations and database constraints match the documented invariants.
- Confirm every privileged route has a negative authorization test.
- Confirm vote duplication, expired sessions, transaction rollback, and
  concurrent submission tests pass.
- Confirm logs, receipts, exports, and result endpoints do not associate a
  selection with a voter and results remain unpublished until authorized.
- Confirm biometric failure paths reject unavailable models and invalid/poor
  quality inputs.
- Confirm dependency licenses, secrets configuration, retention/deletion, and
  deployment limitations are documented.
