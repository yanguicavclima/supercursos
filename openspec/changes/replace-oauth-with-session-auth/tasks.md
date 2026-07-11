## 1. Dependencies & schema

- [x] 1.1 Add `bcryptjs` (and `@types/bcryptjs` if not bundled) to `package.json`.
- [x] 1.2 Update `prisma/schema.prisma`: remove `User.googleId` (and its `@unique`/`@map("google_id")`), add `User.passwordHash String @map("password_hash")`.
- [x] 1.3 Add the `Session` model to `prisma/schema.prisma` (`id`, `userId String @unique @map("user_id")`, `expiresAt DateTime @map("expires_at") @db.Timestamptz(3)`, `createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)`, relation to `User` with `onDelete: Cascade`), mapped to `@@map("sessions")`.
- [x] 1.4 Run `npm run prisma:migrate` to generate and apply the migration locally; verify it applies cleanly against the local Supabase Postgres. (Migration authored manually since `prisma migrate dev` requires interactive confirmation for the data-loss backfill step, which isn't available non-interactively; applied via `prisma migrate deploy` and verified with `prisma migrate status`.)

## 2. Session & auth services

- [x] 2.1 Rewrite `src/modules/auth/session.service.ts`: keep the `jose`-based `encrypt`/`decrypt` using `SESSION_SECRET`, but change the payload to `{ sessionId }`; keep cookie name/options (`httpOnly`, `secure` in prod, `sameSite: "lax"`, `path: "/"`).
- [x] 2.2 Add a session TTL constant (7 days) used both for the JWT expiry and the `Session.expiresAt` value written to the DB.
- [x] 2.3 Rewrite `src/modules/auth/auth.service.ts`:
  - [x] 2.3.1 `getCurrentUser()` (keep `cache()`-wrapped): decrypt the cookie to get `sessionId`, look up `prisma.session.findUnique({ where: { id: sessionId }, include: { user: true } })`, return `null` if missing/expired (and delete the row if expired), otherwise return the associated `user`.
  - [x] 2.3.2 Add `registerUser({ name, email, password })`: reject if email already exists, hash the password with `bcryptjs`, create the `User`.
  - [x] 2.3.3 Add `verifyCredentials({ email, password })`: look up user by email, `bcrypt.compare` against `passwordHash`, return the user or `null` (don't distinguish "no such user" vs "wrong password" in the return/error).
  - [x] 2.3.4 Add `createSessionForUser(userId)`: delete any existing session row(s) for `userId`, then create a new one with a fresh `expiresAt`; return the new session id.
  - [x] 2.3.5 Add `destroySession(sessionId)`: delete the session row by id.
  - [x] 2.3.6 Remove `validateGoogleUser`.

## 3. Signup & login server actions/routes

- [x] 3.1 Add a `signUp` server action: validate input (name/email/password, minimum password length), call `registerUser`, call `createSessionForUser`, encrypt+set the session cookie, redirect into the app; surface validation/duplicate-email errors to the form.
- [x] 3.2 Add a `logIn` server action: call `verifyCredentials`; on failure return a generic "invalid email or password" error; on success call `createSessionForUser`, encrypt+set the session cookie, redirect into the app.
- [x] 3.3 Add a `logOut` server action: read the session id from the cookie, call `destroySession`, clear the cookie, redirect to `/login`.
- [x] 3.4 Delete `src/app/api/auth/google/callback/route.ts` and `src/modules/auth/google.client.ts`.
- [x] 3.5 Fix `src/proxy.ts` (Next.js 16's renamed `middleware.ts` — pre-existing, not created by this change, and missed during design/discovery): add `/signup` to `publicRoutes` (it only allowlisted `/login`, so unauthenticated visitors were redirected away from the signup form before ever reaching it) and change the authentication check from `session?.userId` to `session?.sessionId` to match the new cookie payload shape from Decision #3.

## 4. Login & signup pages

- [x] 4.1 Rewrite `src/app/login/page.tsx`: remove the Google button/icon, add an email+password form wired to the `logIn` action, with a link to `/signup`.
- [x] 4.2 Add `src/app/signup/page.tsx`: name+email+password form wired to the `signUp` action, with a link to `/login`.
- [x] 4.3 Wire up client-side/server-side validation error display for both forms (invalid credentials, duplicate email, weak password).
- [x] 4.4 Wire up a logout control (e.g., in the navbar, per `src/modules/courses/components/navbar.tsx`) to call the `logOut` action.
- [x] 4.5 Use shadcn primitives throughout (per user feedback): add `Label` via `npx shadcn add label`, use it instead of raw `<label>` in both forms; add a `PasswordInput` component (`src/components/ui/password-input.tsx`, `Input` + show/hide toggle using `Eye`/`EyeOff` from `lucide-react`) and use it for both password fields; use the shadcn `Button` (via its `render` prop) for the login/signup switch links and for the navbar logout control instead of raw `<a>`/`<button>`.

## 5. Config & seed data

- [x] 5.1 Remove `GOAUTH_CLIENT_ID`, `GOAUTH_CLIENT_SECRET`, `GOAUTH_REDIRECT_URI` from `.env.example`; keep `SESSION_SECRET`.
- [x] 5.2 Update `prisma/seed.ts` to create the professor/aluno test users with a hashed password (via the same hashing helper used by `registerUser`) instead of a `googleId`.
- [x] 5.3 Re-run `npm run prisma:seed` locally and confirm the seeded users can log in through the new `/login` form.

## 6. Verification

- [ ] 6.1 Manually verify: signup creates a user + session and lands in the authenticated app.
- [ ] 6.2 Manually verify: login with correct credentials succeeds; login with wrong password or unknown email shows the generic error.
- [ ] 6.3 Manually verify single-session enforcement: log in as the same user in two different browsers/sessions, confirm the first session's next request is treated as unauthenticated.
- [ ] 6.4 Manually verify logout clears the cookie and invalidates the DB session (subsequent request is unauthenticated).
- [ ] 6.5 Confirm all existing `getCurrentUser()` call sites (~18 files, e.g. `src/app/layout.tsx`, `src/modules/courses/actions.ts`) still compile and behave correctly against the new implementation.
- [ ] 6.6 Run `npm run build` and confirm it compiles clean with no remaining references to Google OAuth.
