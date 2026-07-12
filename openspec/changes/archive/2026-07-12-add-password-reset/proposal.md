## Why

Users who forget their password currently have no way to regain access to their account — there is only login and signup. This blocks real users and creates support burden. The new `email-delivery` service (`src/modules/email/email.service.ts`) now exists, so we can send a reset link by email.

## What Changes

- Add a "Forgot password?" link on the login page that leads to a request-reset form.
- Add a password reset request flow: user submits their email, and if an account exists for it, the system emails a time-limited, single-use reset link. The response is identical whether or not the email exists, to avoid leaking which emails are registered.
- Add a password reset completion flow: the emailed link opens a "set new password" form; submitting it updates the user's password hash, invalidates the reset token, and invalidates any existing session for that user (forcing re-login everywhere).
- Add a `PasswordResetToken` Prisma model to store hashed, expiring, single-use reset tokens.
- Send the reset email via the existing `emailService.sendEmail` (`src/modules/email/`) — no new email transport work needed.
- Add an `APP_URL` environment variable used to build the absolute reset link included in the email.

## Capabilities

### New Capabilities
- `password-reset`: Requesting and completing a password reset via a time-limited, single-use, emailed link.

### Modified Capabilities
(none — login/signup behavior is unchanged; password reset invalidates sessions using the existing session-deletion mechanism from `user-authentication`, but does not change its requirements)

## Impact

- **New code**: `src/modules/auth` gains password-reset methods (token creation/verification/consumption); new pages `src/app/forgot-password/page.tsx` and `src/app/reset-password/page.tsx`; new server actions for requesting and completing a reset.
- **Database**: new `PasswordResetToken` table (Prisma migration) — hashed token, `userId`, `expiresAt`, `createdAt`.
- **Config**: new `APP_URL` env var (e.g. `http://localhost:3000` in dev) used to build the reset link sent by email.
- **Dependencies**: none new — reuses `bcryptjs` (already used for password hashing) and the existing `emailService`.
- **Consumers**: login page links to the new forgot-password flow.
