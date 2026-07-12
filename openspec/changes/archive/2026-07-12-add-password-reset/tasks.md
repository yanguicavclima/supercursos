## 1. Data Model & Config

- [x] 1.1 Add a `PasswordResetToken` model to `prisma/schema.prisma`: `id`, `userId` (FK to `User`, cascade delete), `tokenHash`, `expiresAt`, `createdAt`, `usedAt` (nullable), mapped to `password_reset_tokens` with `snake_case` columns and an index on `userId`.
- [x] 1.2 Run `prisma migrate dev` to generate and apply the migration.
- [x] 1.3 Add `APP_URL` to `.env.example` (documented) and `.env` (`http://localhost:3000`).

## 2. Auth Service: Token Lifecycle

- [x] 2.1 Add `createPasswordResetToken(userId)` to `authService`: generate a random token (`crypto.randomBytes(32).toString("base64url")`), store `bcrypt.hash(token)` with a 1-hour `expiresAt`, invalidate (delete or mark used) any other outstanding unused tokens for that user, and return the raw token.
- [x] 2.2 Add `consumePasswordResetToken(token, newPassword)` to `authService`: re-hash-compare the submitted token against stored `tokenHash` values for unused, unexpired tokens; on match, hash and set the new password, mark the token `usedAt`, delete the user's existing `Session` row, and return the user; return `null` on no match/expired/used token.
- [x] 2.3 Add a scheduled-free cleanup consideration: skip for now — expired/used tokens are simply excluded from lookups (no cron needed for this change).

## 3. Server Actions

- [x] 3.1 Add `requestPasswordReset(prevState, formData)` server action in `src/modules/auth/actions.ts`: validate email format, look up the user, and if found call `createPasswordResetToken` + `emailService.sendEmail` with a link `${process.env.APP_URL}/reset-password?token=<raw-token>`; always return the same generic success message regardless of whether a user was found.
- [x] 3.2 Add `resetPassword(prevState, formData)` server action: validate the new password against `MIN_PASSWORD_LENGTH`, call `consumePasswordResetToken`, and on success redirect to `/login` with a success indicator; on failure (invalid/expired/used token, weak password) return an error state.

## 4. Pages

- [x] 4.1 Create `src/app/forgot-password/page.tsx` (client component, `useActionState` + `useFormStatus`, following `src/app/login/page.tsx`'s Card/Input/Label pattern): email field, submit button, generic success/error message display.
- [x] 4.2 Create `src/app/reset-password/page.tsx`: reads `token` from the URL search params, shows a new-password + confirm-password form, submits to `resetPassword`, shows validation errors (including "link expired/invalid" if the action reports token failure) and a link back to `/forgot-password` to request a new one.
- [x] 4.3 Add a "Forgot password?" link on `src/app/login/page.tsx` next to the password field, pointing to `/forgot-password`.

## 5. Verification

- [x] 5.1 Start the Mailcatcher container (`npm run services:email:up`) and the dev server, then walk the full flow: request reset for a real seeded user's email, confirm the email in Mailcatcher (`http://localhost:1080`), follow the link, set a new password, confirm redirect to `/login`.
- [x] 5.2 Confirm the old session is invalidated: log in as the user first, complete the reset, and verify the original session cookie no longer authenticates a request.
- [x] 5.3 Confirm requesting a reset for a non-existent email shows the same generic message and creates no token/email.
- [x] 5.4 Confirm reusing an already-consumed reset link is rejected.
- [x] 5.5 Run `npx tsc --noEmit` to confirm the new code type-checks.
