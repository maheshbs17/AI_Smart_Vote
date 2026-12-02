# AI Smart Vote — Frontend

AI-powered electronic election management and voting software frontend built with React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, React Hook Form, Zod, i18next, Framer Motion, GSAP, Lenis, React Three Fiber, and Recharts.

> **Status Disclosure:** AI Smart Vote does not claim government approval, official certification, or live public-election deployment until independent security validation, legal authorization, and election certification are established. It does not use blockchain.

## Environment Variables

Copy `.env.example` to `.env` if you need to override the default proxy:

```env
VITE_API_BASE_URL=
```

By default, Vite proxies `/api` requests to `http://127.0.0.1:8000` (configurable via `API_PROXY_TARGET`).

## Local Development

```bash
npm install
npm run dev
```

## Checks & Testing

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

## Route Map

- **Public (17 pages):** `/`, `/about`, `/upcoming-elections`, `/schedule`, `/constituencies`, `/voter-information`, `/candidates`, `/how-to-vote`, `/ai-verification`, `/security`, `/transparency`, `/results`, `/accessibility`, `/faq`, `/contact`, `/terms`, `/privacy`
- **Authentication:** `/login`, `/official-login`, `/register`, `/forgot-password`, `/reset-password`, `/account-recovery`, `/session-expired`, `/unauthorized`. Citizen authentication uses Supabase email/password; optional mobile numbers are not used to sign in. Email confirmation uses a Supabase confirmation link when enabled.
- **Citizen & Voter Portal (`/citizen`, `/voter`):** `/citizen`, `/citizen/profile`, `/citizen/enrollment`, `/citizen/elections`, `/citizen/status`, `/citizen/results`, `/citizen/settings`, `/citizen/verify/:electionId`, `/citizen/ballot/:electionId`, `/citizen/confirmation`
- **Election Authority Portal (`/authority`, `/admin`):** `/authority`, `/authority/voters`, `/authority/constituencies`, `/authority/candidates`, `/authority/elections`, `/authority/security`, `/authority/results`, `/authority/settings`
- **Polling Officer Portal (`/polling-officer`):** `/polling-officer`
- **Candidate Portal (`/candidate`):** `/candidate`
- **Independent Auditor Portal (`/auditor`):** `/auditor`, `/auditor/logs`, `/auditor/integrity`
- **Security Operations Portal (`/security-ops`):** `/security-ops`
- **Research & Evaluation Portal (`/research`):** `/research`, `/research/face`, `/research/liveness`, `/research/iris`
