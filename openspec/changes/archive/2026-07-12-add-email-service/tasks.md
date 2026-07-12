## 1. Dependencies & Config

- [x] 1.1 Add `nodemailer` to `dependencies` and `@types/nodemailer` to `devDependencies` in `package.json`, then install.
- [x] 1.2 Add `RESEND_API_KEY`, `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT` to `.env.example` with comments explaining dev defaults vs. production requirements.
- [x] 1.3 Add the same variables to local `.env` with working dev defaults (`SMTP_HOST=localhost`, `SMTP_PORT=1025`, empty/placeholder `RESEND_API_KEY` and `EMAIL_FROM`).

## 2. Email Service

- [x] 2.1 Create `src/modules/email/email.service.ts` with a memoized `getTransport()` that builds a `nodemailer` SMTP transport: dev config (`SMTP_HOST`/`SMTP_PORT`, no auth) when `NODE_ENV !== "production"`, Resend SMTP relay (`smtp.resend.com:465`, user `resend`, password `RESEND_API_KEY`) when `NODE_ENV === "production"`.
- [x] 2.2 Throw a clear configuration error on first send if `NODE_ENV === "production"` and `RESEND_API_KEY` or `EMAIL_FROM` is missing.
- [x] 2.3 Implement `sendEmail(input: { to: string | string[]; subject: string; html?: string; text?: string })` using `EMAIL_FROM` as the default `from` address, following the singleton service-class pattern used in `src/modules/auth/auth.service.ts`.
- [x] 2.4 Export a singleton instance (`emailService`) as the module's default export.

## 3. Verification

- [x] 3.1 Run `npm run services:email:up` to start the Mailcatcher container.
- [x] 3.2 Send a test email via `emailService.sendEmail` in dev and confirm it appears at `http://localhost:1080`.
- [x] 3.3 Confirm `npm run build` / `tsc` type-checks with the new module and env var usage.
