## Context

The app has no email-sending capability yet. `src/infra/email.yaml` already defines a `mailcatcher` container (SMTP on `1025`, web UI on `1080`) and `package.json` already has `services:email:up` / `services:email:down` scripts to run it. There is no code that talks to it yet, and no production email provider is wired up. The user has decided: `nodemailer` as the sending library, Resend as the production provider, and no code-path fork beyond transport configuration.

Other infra modules (`src/infra/database.ts`) follow a pattern of a single module-level instance created from `process.env`, exported as a default. `src/modules/*` are Prisma/service-oriented modules (see `src/modules/auth/auth.service.ts`) that export a singleton `class`-based service instance as the module's public API.

## Goals / Non-Goals

**Goals:**
- One `sendEmail` function that callers use regardless of environment.
- Local dev sends land in Mailcatcher (viewable at `http://localhost:1080`) with zero manual setup beyond `npm run services:email:up`.
- Production sends go through Resend using an API key, without adding an unofficial/unmaintained npm package.
- Fail loudly (throw) if required production env vars are missing when `NODE_ENV === "production"`.

**Non-Goals:**
- No email templating system (HTML/React-email templates) — this change only wires up the transport and a minimal `sendEmail(input)` API. Templates are for a future change.
- No queueing/retry/background-job infrastructure for email — sends are synchronous, fire-and-await.
- No inbound email handling — outbound only.

## Decisions

**1. Use Resend's SMTP relay instead of a third-party "nodemailer-resend" transport package.**
Resend exposes a standard SMTP relay (`smtp.resend.com:465`, user `resend`, password = API key). This means both dev and prod use `nodemailer.createTransport()` with plain SMTP config — only host/port/auth differ. This avoids depending on an unofficial community package for the Resend integration and keeps the transport code identical across environments (only config changes).
- *Alternative considered*: Resend's official `resend` SDK (not nodemailer-based). Rejected because the user explicitly asked for nodemailer as the sending API, with Resend only as the production backend.

**2. Environment-based transport selection lives inside the email module, not at call sites.**
A single `getTransport()` picks SMTP config based on `NODE_ENV`. Call sites only ever call `sendEmail({ to, subject, html/text })`.
- Dev config defaults (host `localhost`, port `1025`, no auth) match `src/infra/email.yaml` so `npm run services:email:up` works with zero `.env` changes beyond what's already there.
- Prod config requires `RESEND_API_KEY` and a verified `EMAIL_FROM` address; the module throws early if these are missing in production rather than failing silently or falling back to dev config.

**3. New env vars, all optional in dev (defaulted), required in prod:**
- `RESEND_API_KEY` — Resend API key, used as SMTP password in production.
- `EMAIL_FROM` — default "from" address for outgoing mail (must be a Resend-verified sender/domain in production).
- `SMTP_HOST` (default `localhost` in dev) / `SMTP_PORT` (default `1025` in dev) — override the local Mailcatcher target if needed (e.g. Docker Desktop networking quirks).

**4. Module shape follows the existing service-singleton pattern** (`src/modules/auth/auth.service.ts`): `src/modules/email/email.service.ts` exports a class instance as default, with a `sendEmail` method. Transport creation is memoized (created once, reused) rather than per-send.

## Risks / Trade-offs

- [Mailcatcher container not running locally] → `sendEmail` will throw an ECONNREFUSED-style error in dev. Mitigation: document `npm run services:email:up` as a prerequisite; this is already a pre-existing script, not new.
- [Resend SMTP relay behaves differently than Resend's HTTP API in edge cases (rate limits, attachment size limits)] → Acceptable for a first version; revisit if production sending needs (attachments, batch sends) exceed SMTP relay limits.
- [Missing/invalid `RESEND_API_KEY` in production] → Module throws on first send attempt with a clear error rather than silently dropping mail.

## Migration Plan

No data migration. Rollout is additive:
1. Add dependencies and env vars.
2. Add `src/modules/email/email.service.ts`.
3. Verify against local Mailcatcher (`npm run services:email:up`, send a test email, confirm it appears at `http://localhost:1080`).
4. Set `RESEND_API_KEY` and `EMAIL_FROM` in production environment before any production call site relies on this service.

No rollback concerns beyond removing the module/env vars, since nothing else depends on it yet.

## Open Questions

- None blocking. Templating/queueing can be scoped as follow-up changes once a concrete email (e.g. verification email) needs to be sent.
