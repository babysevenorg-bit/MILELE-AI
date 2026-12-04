# MILELE AI

**Intelligence Without Boundaries.**

MILELE AI is a universal AI platform. This repository contains the **MILELE AI Web** application — the central online platform of the MILELE AI ecosystem. It is independently useful while sharing its backend with the upcoming MILELE AI mobile app (React Native): one account, one identity, one conversation ecosystem, multiple devices.

- Cloud intelligence on the web today.
- Cloud and local (on-device) intelligence on mobile next.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York) + Lucide icons
- **Database:** Neon PostgreSQL + Prisma ORM
- **Auth:** Server-side session tokens (scrypt-hashed passwords, hashed session tokens, httpOnly cookie for web + `Authorization: Bearer` for mobile)
- **AI:** Modular provider architecture (MILELE Cloud always-on; NVIDIA + OpenRouter activate when keys are set)
- **State:** Zustand (client) + TanStack Query (server)
- **Validation:** Zod

## Getting started

### Prerequisites
- Node.js 20+ / Bun
- A Neon PostgreSQL project (free tier works)

### Setup
1. Install dependencies:
   ```bash
   bun install
   ```
2. Copy env and add your Neon string:
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to your Neon **pooled** connection string:
   ```
   postgresql://USER:PASSWORD@ep-XXX-pooler.REGION.aws.neon.tech/milele?sslmode=require
   ```
3. Create the database schema:
   ```bash
   bun run db:push
   ```
4. Run the dev server:
   ```bash
   bun run dev
   ```
   Open http://localhost:3000

### Cloud AI providers (optional)
Add any of these to `.env` to enable additional providers. MILELE Cloud is always available; NVIDIA and OpenRouter activate automatically when their keys are present.
```
NVIDIA_API_KEY=...
OPENROUTER_API_KEY=...
```

## Project structure
```
prisma/            # Database schema (Neon PostgreSQL)
src/
  app/             # Next.js App Router (single-route UI shell on / + /api/v1/*)
    api/v1/        # Versioned REST API (shared with mobile)
  components/      # UI: marketing, auth, onboarding, dashboard, chat, models, profile, settings
  features/
  server/services/ # Server-side business logic (auth, conversation, usage)
  lib/             # db, session, crypto, AI providers, api client, utils
  stores/          # Zustand stores
  schemas/         # Zod validation schemas
  types/           # Shared TypeScript types
```

## API
All endpoints are under `/api/v1/` and return a consistent `{ ok, data } | { ok: false, error }` envelope. Auth is via session cookie (web) or `Authorization: Bearer <token>` (mobile).

- `auth/` — signup, login, logout, me, sessions
- `onboarding`, `profile`, `preferences`
- `conversations`, `conversations/:id/messages`
- `ai/chat` (SSE streaming), `ai/providers`, `ai/models`
- `usage`, `notifications`

## Security
- Passwords hashed with scrypt; session tokens stored **hashed** in the DB.
- Per-user conversation ownership enforced on every read/write.
- Zod input validation on all API routes; rate limiting on auth + AI endpoints.
- Provider API keys never reach the client — all AI calls run server-side.
- Account deletion revokes all sessions.

## Deployment (Vercel)
1. Push to GitHub.
2. Import the repo in Vercel.
3. Add env vars: `DATABASE_URL` (Neon pooled), `AUTH_SECRET`, `APPLICATION_URL`, and any provider keys.
4. Deploy. The Next.js output is `standalone`.

## License
© 2025 MILELE AI. All rights reserved.
