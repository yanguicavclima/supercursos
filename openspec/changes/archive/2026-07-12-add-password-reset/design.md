## Context

Auth today (`src/modules/auth/`) is a `bcryptjs`-hashed password + single DB-backed session per user (`user-authentication` capability), with a service-singleton pattern (`authService`, `sessionService`) and `"use server"` actions in `actions.ts` consumed by client form components (`useActionState`). Email sending now exists via `emailService.sendEmail` (`src/modules/email/email.service.ts`), added in the `add-email-service` change, with a dev transport (Mailcatcher) and a prod transport (Resend SMTP relay). This change adds the missing "I forgot my password" path on top of both.

## Goals / Non-Goals

**Goals:**
- Let a user regain account access via an emailed link, without ever exposing whether a given email is registered.
- Reset tokens are single-use, time-limited, and stored so a database leak doesn't hand out working tokens (store a hash, not the raw token).
- Completing a reset invalidates the user's existing session (consistent with the "single active session" model already in place).

**Non-Goals:**
- No rate limiting / anti-abuse layer (e.g. CAPTCHA, per-IP throttling) — out of scope for this change; flagged as an open question below.
- No "change password while logged in" flow (that's a different, already-authenticated feature) — this change is specifically for a user who is locked out.
- No email template system — the reset email is a minimal inline HTML/text message, consistent with `email-delivery`'s current non-goal of no templating.

## Decisions

**1. Store a hash of the reset token, not the raw token — same pattern as passwords, not as sessions.**
The session JWT is verified cryptographically (`session.service.ts`) and the DB row is just a revocation check. Reset tokens are different: the raw token is emailed to the user and is the only proof of email ownership, so if the `password_reset_tokens` table were ever exposed, raw tokens stored in plaintext would let an attacker reset any pending account. Generate a random token with `crypto.randomBytes(32).toString("base64url")`, store `bcrypt.hash(token)` (reusing `bcryptjs`, already a dependency), and email the raw token embedded in the reset link. Verification re-hashes the submitted token and compares — same shape as password verification.
- *Alternative considered*: store raw token with a DB unique index (like sessions do with session ids inside JWTs). Rejected because, unlike the session id (which is meaningless without the JWT's HMAC signature), the reset token itself is the entire credential — it must not be recoverable from a DB dump.

**2. New `PasswordResetToken` Prisma model, not reuse of `Session`.**
Sessions represent "is logged in"; reset tokens represent "is allowed to set one new password, once." Conflating them would make the single-active-session invariant harder to reason about. Model: `id`, `userId`, `tokenHash`, `expiresAt`, `createdAt`, `usedAt` (nullable — set on consumption instead of deleting, so a reused link can be told apart from a made-up one for support purposes; either way it's rejected).
- Expiry: 1 hour, matching common practice for reset links (short enough to limit exposure, long enough for a user to check email).

**3. Request-reset flow always returns the same generic success message, regardless of whether the email exists.**
Mirrors the existing login requirement ("SHALL NOT reveal whether a failed login was due to an unknown email or an incorrect password"). If the email doesn't match a user, the action does nothing (no token created, no email sent) but still shows "If that email is registered, we've sent a reset link."

**4. Completing a reset invalidates the user's existing session using `authService`'s existing session-deletion, and does NOT auto-login the user.**
After a successful reset, the user is redirected to `/login` with a success message, not directly logged in. This is deliberately conservative: whoever completed the reset just proved control of the email inbox, not of the device — an attacker who intercepted the email in transit but doesn't control the browser shouldn't get a live session. Any active session on `/` (a different tab/device) is invalidated by deleting the user's `Session` row, forcing re-authentication everywhere.

**5. Reset link format: `${APP_URL}/reset-password?token=<raw-token>`.**
`APP_URL` is a new env var (`http://localhost:3000` in dev; the deployed origin in prod) — nothing in the codebase currently exposes the app's own base URL, so it must be added. The token also identifies the user implicitly (looked up via the token hash, not passed as a separate `userId` param), so the link itself is the entire credential.

## Risks / Trade-offs

- [No rate limiting on reset requests] → An attacker could spam the request-reset endpoint. Mitigation: out of scope for this change per Non-Goals, but the generic response and short token expiry limit the damage; flagged as an open question for a follow-up change if abuse is observed.
- [Token stored hashed means no way to "resend the same link"] → Acceptable; each request-reset submission simply issues a new token (old unused tokens for that user are left to expire naturally, or optionally invalidated on new request — see task list).
- [Email delivery failure during request-reset] → Since the response is generic either way, a transport failure (e.g. Mailcatcher down in dev) should not be shown to the user as a distinguishable error; log server-side and still show the generic success message so behavior stays indistinguishable from "email not registered."

## Migration Plan

Additive, no destructive changes:
1. Add `PasswordResetToken` model + Prisma migration.
2. Add `APP_URL` to `.env` / `.env.example`.
3. Add token creation/verification/consumption methods to `authService` (or a new `passwordResetService` — see tasks).
4. Add request-reset and complete-reset server actions + pages.
5. Add "Forgot password?" link on the login page.
6. Verify end-to-end against local Mailcatcher.

No rollback concerns beyond reverting the migration and code, since nothing depends on this yet.

## Open Questions

- Rate limiting / abuse prevention for the request-reset endpoint is deferred — revisit if this becomes a real-world concern.
- Whether to invalidate all *other* outstanding reset tokens for a user when a new one is requested: recommended (avoids multiple valid links floating around) and included in tasks, but not strictly required by the spec.
