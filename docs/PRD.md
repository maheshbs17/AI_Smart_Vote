# Product Requirements

## Purpose and scope

AI-Smart-Vote is an academic prototype for controlled institutional and mock
elections. It demonstrates a full-stack voting workflow with optional
consent-based biometric checks. It is not certified or suitable for public
elections, legal elections, or other high-stakes decisions.

The application has four role-specific portals: voter, administrator, auditor,
and research/evaluation. Every role and every privileged operation must be
authorized by the backend; hiding a page or button is not authorization.

## Roles

- **Voter:** register, manage consent, enroll or delete biometric templates,
  verify identity, review eligible elections, cast one ballot, and view a
  generic receipt and results when published.
- **Administrator:** manage voters, candidates, elections and eligibility;
  administer enrollment records; close elections; and publish results.
- **Auditor:** read audit and authentication events, duplicate-submission
  monitoring, integrity reports, and privacy-preserving exports. No write
  access to election or ballot data.
- **Researcher:** run disclosed experiments on consented or appropriately
  authorized samples, inspect measured verification metrics, and export
  collected results. No synthetic or fabricated results may be presented as
  experimental measurements.

## Required voting workflow

1. Register and authenticate.
2. Read and record explicit biometric consent before enrollment or biometric
   processing. Consent must be revocable, with deletion of linked biometric
   templates when requested.
3. Enroll supported biometric templates after quality checks.
4. Start verification for an eligible, open election.
5. Complete face verification, a server-issued randomized and time-bounded
   liveness challenge, and iris verification.
6. Validate voter eligibility on the server and issue a short-lived,
   election-scoped verification session.
7. Present the ballot without live standings or identifying information.
8. Confirm the selected candidate, then submit once.
9. Atomically persist the ballot and consume the voter's election eligibility.
   Return a generic receipt that does not disclose or encode the selection.

The backend must repeat all eligibility, election-state, verification-session,
and duplicate-vote checks at submission time. Client-side checks are only for
user experience.

## Functional requirements

### Voter

- Account registration, login, logout, and secure session lifecycle.
- Consent capture and withdrawal with timestamp and policy version.
- Biometric enrollment and deletion with clear quality/model availability
  errors; no success-shaped fallback when processing cannot run.
- Election list filtered to elections for which the voter is eligible.
- Face, liveness, and iris verification steps with accessible status and
  recoverable errors.
- Distraction-free ballot review, explicit confirmation, duplicate-submit
  protection, and generic receipt.
- Results visible only after authorized publication.

### Administrator

- Manage voter accounts, candidate records, election details, schedules, and
  eligibility lists with role checks and audit events.
- Manage biometric enrollment status, not raw biometric imagery.
- Enforce valid election state transitions and prohibit edits after closure
  where they could affect recorded votes.
- Close elections and publish results through explicit authorized actions.

### Auditor

- Read-only, paginated, time-filtered authentication and security audit logs.
- Detect and report duplicate submission attempts and integrity anomalies.
- Export only the minimum privacy-preserving fields needed for audit.
- Never expose candidate selections joined to voter identities.

### Research and evaluation

- Store real experiment runs, protocol/version metadata, sample counts, and
  calculated outcomes.
- Report face and iris verification metrics, liveness metrics (FAR, FRR,
  APCER, BPCER), latency, and concurrency results only when supported by
  collected observations.
- Label missing measurements and small/biased datasets; do not infer or
  manufacture results.
- Export measured data to CSV with appropriate privacy controls.

## Biometric and privacy requirements

- Use a legitimately licensed ArcFace-compatible model and document its model
  source, version, license, and required setup before claiming face
  recognition is available.
- Face matching uses extracted embeddings and cosine similarity. Enrollment
  and matching reject samples that fail minimum quality checks.
- Liveness uses facial landmarks, eye aspect ratio for blink detection, and
  randomized time-limited blink/head-movement challenges validated over time.
- Iris matching must use validated segmentation and template extraction, for
  example Open-IRIS or a compatible implementation, and masked Hamming
  distance. Landmark detection alone is not iris recognition.
- If a model, camera, or required dependency is unavailable, the affected
  check fails explicitly; biometric verification must never be simulated.
- Avoid retaining raw biometric images. Encrypt retained templates and make
  deletion consent-based, auditable, and effective.

## Non-functional requirements

- React, TypeScript, Vite, Tailwind CSS; Python and FastAPI; PostgreSQL,
  SQLAlchemy, and Alembic.
- Validate all request data and use secure password hashing, short-lived
  sessions, backend role authorization, rate limiting, and CSRF protection
  when cookie-based authentication is used.
- Use database constraints and transactions for eligibility and vote
  uniqueness. A failed submission must not leave a ballot without its
  corresponding voting status, or vice versa.
- Keep candidate selections separated from voter identifiers wherever
  practical, including audit logs, receipts, and research exports.
- Meet accessible, responsive UI expectations. Voting screens prioritize
  clarity and focus over animation.
- Do not use blockchain.

## UI direction

Use an editorial, premium light visual system: warm ivory backgrounds,
terracotta actions, lavender-grey surfaces, olive-green accents, and dark-olive
typography. Provide original branding and abstract voting/biometric-inspired
graphics rather than implying government endorsement. Use generous spacing,
oversized type, responsive layouts, and accessible contrast. Motion and
decorative effects must be restrained or disabled for reduced-motion users,
and must not distract during ballot review or submission.

## Acceptance criteria

A feature is complete only when its backend behavior is implemented, protected
by server-side authorization and validation, covered by focused automated
tests, and documented. A screen or mock response alone does not satisfy a
requirement. See `TASKS.md` for current implementation and test status.
