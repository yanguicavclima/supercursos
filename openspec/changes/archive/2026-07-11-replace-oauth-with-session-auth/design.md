## Context

Today `src/modules/auth/` is a hand-rolled Google OAuth flow: `google.client.ts` builds the auth URL and exchanges the code, `api/auth/google/callback/route.ts` upserts the `User` by `googleId` and calls `sessionService.encrypt({ userId })` (a `jose` HS256 JWT, `SESSION_SECRET`), and sets it as an httpOnly `session` cookie. There is no DB record of sessions — the JWT signature and its 7-day expiry are the only source of truth, so a session cannot be revoked, listed, or limited to one-per-user. `authService.getCurrentUser()` (React `cache()`-wrapped) decrypts the cookie and does `prisma.user.findUnique`; every protected page/server action calls this directly since there is no `middleware.ts`.

Prisma (not Supabase Auth) is the DB layer (`src/infra/database.ts`, `@prisma/adapter-pg`), and stays that way — `openspec/changes/migrate-to-supabase` only concerns Postgres hosting, not auth.

There is also a `src/proxy.ts` (Next.js 16 renamed `middleware.ts` to `proxy.ts`) that does a lightweight, cookie-only redirect-if-logged-out check ahead of every route except `/login`. It decrypts the session cookie but does not hit the database — it's an optimistic UX gate, not the authoritative check. It needed updating for this change (see Decisions) but doesn't change the "no centralized DB-backed auth in middleware" non-goal below.

## Goals / Non-Goals

**Goals:**
- Replace Google OAuth with email + password credentials, with separate `/login` and `/signup` pages/forms.
- Make sessions server-authoritative: a `Session` row per login, looked up on every request — not just a signed token.
- Enforce exactly one active session per user: logging in anywhere invalidates the previous session everywhere.
- Keep the session cookie encrypted (not a bare DB id) and validate it both cryptographically and against the DB record on each request.
- Preserve the existing `authService.getCurrentUser()` / `useAuth()` contract so the ~18 call sites and `auth.context.tsx` don't need to change shape.

**Non-Goals:**
- Password reset / "forgot password" flow (email delivery is out of scope for this change).
- Email verification on signup.
- Multi-session support (e.g., "stay logged in on 2 devices") — explicitly one session per user, by design.
- Centralizing route protection into `middleware.ts` — out of scope; keep the current per-page `getCurrentUser()` pattern, just change what it validates against.
- Rate limiting / brute-force lockout on login (worth a follow-up change, not required here).

## Decisions

**1. Password hashing: `bcryptjs`, not native `bcrypt`/`argon2`.**
`bcryptjs` is pure JS — no native addon to compile. This project already hit native-dependency friction during the Supabase Postgres migration (port collisions, `node-gyp`-style setup pain on Windows dev machines per `openspec/changes/migrate-to-supabase`), so avoiding another native binding keeps `npm install` reliable across contributors' machines. Cost factor 12 (current OWASP-reasonable default for bcrypt). Alternative considered: Node's built-in `crypto.scrypt` (zero dependencies) — rejected only because bcrypt's one-line `hash`/`compare` API and salt handling is less error-prone to wire up correctly than raw `scrypt`.

**2. New `Session` table, one row per active login, `userId` is `@unique`.**
```prisma
model Session {
  id        String   @id @default(uuid())
  userId    String   @unique @map("user_id")
  expiresAt DateTime @map("expires_at") @db.Timestamptz(3)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}
```
Making `userId` unique means the DB itself enforces "at most one session per user" — login is implemented as delete-existing-then-create (or a single upsert) inside a transaction, so there is never a window with two valid rows for the same user. This directly satisfies "auto-disconnect the previous session on new login."

**3. Cookie stays encrypted (reuse `jose`/`SESSION_SECRET`), but now wraps a `sessionId`, not a self-sufficient claim.**
`sessionService.encrypt({ sessionId })` / `.decrypt()` keeps today's `jose` HS256 approach (already a dependency, already understood by the team) — only the payload shape changes from `{ userId }` to `{ sessionId }`. Crucially, `getCurrentUser()` no longer trusts the decrypted payload alone: it decrypts the cookie to get `sessionId`, then does `prisma.session.findUnique({ where: { id: sessionId }, include: { user: true } })` and checks `expiresAt > now`. This is the "encrypted AND checked" requirement — the JWT proves the cookie wasn't tampered with, the DB lookup proves the session is still valid/not revoked. A DB-deleted session becomes unusable immediately, even if the encrypted cookie itself is still technically valid.

**4. Signup and login are separate routes/forms, both server actions.**
- `POST` server action `signUp({ name, email, password })`: validates input, checks `email` uniqueness, hashes password, creates `User`, creates the `Session` row, sets the cookie, redirects — mirrors the old callback route's shape but without Google.
- `POST` server action `logIn({ email, password })`: looks up `User` by `email`, `bcrypt.compare`, on success deletes any existing session for that user and creates a new one, sets the cookie, redirects. Generic error message on failure ("invalid email or password") that doesn't reveal whether the email exists.
- `logOut()`: deletes the `Session` row by id (from the decrypted cookie) and clears the cookie.

**5. `src/proxy.ts` updated in place, not removed.**
It already existed pre-change as a cookie-only optimistic gate (redirect to `/login` if the cookie doesn't decrypt), separate from the authoritative DB-backed check in `getCurrentUser()`. It needed two changes to stay correct: its public-route allowlist only contained `/login` (so `/signup` was being redirected before a new user could ever reach the signup form), and it read `session.userId` from the decrypted payload, which no longer exists now that the payload shape is `{ sessionId }` (Decision #3). Both are fixed; the proxy still does not query the database — it stays a lightweight pre-check, consistent with the Non-Goal of not centralizing full session/DB validation into it.

**6. Session expiry: keep a 7-day `expiresAt`, checked lazily, no cron.**
On every `getCurrentUser()` call, if the session row's `expiresAt` has passed, treat it as unauthenticated and delete the row (lazy cleanup) rather than adding a scheduled job. Matches the current TTL and avoids new infra (pg_cron, background workers) for what is a low-volume cleanup concern.

## Risks / Trade-offs

- **[Risk]** Existing Google-authenticated users (including the seeded professor/aluno test accounts) have no password and will be locked out the moment `googleId` is dropped. → **Mitigation**: this is a pre-launch/dev-stage project (no evidence of real production users yet); `prisma/seed.ts` is updated to create password-based test accounts. If real users exist by ship time, a one-off script to force a password-reset-via-email would be needed — flagged as an Open Question below, not built in this change.
- **[Risk]** One-session-per-user means a legitimate second device (e.g., phone + laptop) always kicks out the first. → **Mitigation**: this is the explicit requirement, not an accident; acceptable trade-off per the request.
- **[Risk]** `bcryptjs` (pure JS) is slower than native `bcrypt`/`argon2` under high concurrency. → **Mitigation**: acceptable at this project's current scale; revisit if login throughput becomes a bottleneck.
- **[Trade-off]** No rate limiting on login means the endpoint is brute-forceable in principle. → **Mitigation**: bcrypt's cost factor already slows guessing significantly; explicit rate limiting is deferred as a follow-up rather than blocking this change.

## Migration Plan

1. Add Prisma migration: drop `User.googleId` (and its unique index), add `User.passwordHash String`, add the new `Session` model.
2. Update `prisma/seed.ts` to create the professor/aluno test users with a hashed password instead of a `googleId`.
3. Implement `signUp`/`logIn`/`logOut` server actions and the new `/login` + `/signup` pages; delete the Google client, callback route, and Google button.
4. Update `session.service.ts` and `auth.service.ts` per Decisions #2–#3; all existing `getCurrentUser()` call sites are unaffected since the function's return shape (`User | null`) doesn't change.
5. Remove `GOAUTH_*` from `.env.example`; keep `SESSION_SECRET`.
6. Rollback strategy: this is a breaking, non-backward-compatible auth swap (old JWT cookies won't decrypt/match the new payload shape and `googleId` will no longer exist) — rollback means reverting the migration + code together, not a partial toggle. No feature flag is planned given there's no production user base to protect yet.

## Open Questions

- If/when real users exist before this ships, do we need a bulk "set your password" email flow, or is a manual reset acceptable given expected low user count?
- Should the login error for "unknown email" vs "wrong password" ever differ (e.g., for support purposes) — current design intentionally keeps both generic.
