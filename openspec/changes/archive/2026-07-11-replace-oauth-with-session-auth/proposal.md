## Why

Authentication currently relies exclusively on Google OAuth with stateless JWT session cookies (no DB record of sessions, no way to revoke a session, no way to limit a user to one active session). We need a self-contained email + password login, with real session tracking so a login from a new device invalidates the previous one and sessions can be revoked server-side.

## What Changes

- **BREAKING**: Remove Google OAuth entirely — `src/modules/auth/google.client.ts`, the `/api/auth/google/callback` route, the "Continuar com Google" button, and the `GOAUTH_*` env vars are deleted. `User.googleId` is dropped from the schema.
- **BREAKING**: `User` gains a `passwordHash` column. Existing users (seeded via Google OAuth) have no password and cannot log in until one is set — the seed script is updated to create password-based test users; production migration strategy is addressed in `design.md`.
- Add a `/login` page (email + password form) and a separate `/signup` page (name + email + password form), replacing the single Google-only login page.
- Add password hashing or verification on the server for signup and login (library choice in `design.md`).
- **BREAKING**: Replace stateless JWT sessions with DB-backed sessions — a new `Session` table stores one row per active login (`id`, `userId`, `expiresAt`, `createdAt`, etc.). The session cookie stores only an encrypted session id, checked against this table on every request.
- On successful login, any existing session(s) for that user are deleted/invalidated before the new one is created, enforcing **one active session per user** — the prior device/browser is signed out on its next request.
- Add a logout action that deletes the DB session row and clears the cookie.
- Add a periodic/lazy cleanup path for expired session rows (design decision, not a new user-facing feature).

## Capabilities

### New Capabilities
- `user-authentication`: Email/password signup, email/password login, DB-backed single-active-session enforcement, logout, and session validation for protected routes.

### Modified Capabilities
(none — no existing spec covers authentication today)

## Impact

- **Code removed**: `src/modules/auth/google.client.ts`, `src/app/api/auth/google/callback/route.ts`, Google button/markup in `src/app/login/page.tsx`.
- **Code added/changed**: `src/app/login/page.tsx` (email+password form), new `src/app/signup/page.tsx`, new server actions/routes for signup, login, logout; `src/modules/auth/session.service.ts` (DB-backed instead of stateless JWT), `src/modules/auth/auth.service.ts` (`validateGoogleUser` replaced by `registerUser`/`verifyCredentials`), `src/modules/auth/auth.context.tsx` (unaffected in shape, same `useAuth()` contract).
- **Database**: `prisma/schema.prisma` — drop `User.googleId`, add `User.passwordHash`, add new `Session` model; new Prisma migration.
- **Config**: `.env.example` — remove `GOAUTH_*`, keep `SESSION_SECRET` (used to encrypt the session-id cookie).
- **Seed data**: `prisma/seed.ts` updated to create password-based users instead of Google-linked ones.
- **Dependencies**: add a password hashing library (see `design.md`); remove no dependencies (no OAuth library was in use — Google flow was hand-rolled).
