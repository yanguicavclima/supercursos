## Why

The application has no way to send transactional email (e.g. verification, notifications) yet. We need a single email-sending service that works locally against a Mailcatcher container (`src/infra/email.yaml`) and against Resend in production, without call sites needing to know which provider is active.

## What Changes

- Add a `nodemailer`-based email service in `src/modules/email` with a single `sendEmail` entry point.
- In development (`NODE_ENV !== "production"`), the service sends via plain SMTP to the local Mailcatcher container (`localhost:1025`, no auth).
- In production, the service sends via Resend's SMTP relay (`smtp.resend.com`), authenticated with a Resend API key — both environments go through `nodemailer`'s standard SMTP transport, only the connection config differs.
- Add the required environment variables to `.env` and `.env.example` (Resend API key, default from-address, and dev SMTP host/port with sane local defaults).
- Add `nodemailer` (and `@types/nodemailer` as a dev dependency).

## Capabilities

### New Capabilities
- `email-delivery`: Sending transactional emails from the application, with a local SMTP (Mailcatcher) transport in development and Resend in production.

### Modified Capabilities
(none)

## Impact

- **New code**: `src/modules/email/` (email service + transport selection).
- **Dependencies**: `nodemailer`, `@types/nodemailer` (dev).
- **Config**: `.env` / `.env.example` — new variables for Resend API key, default from-address, and dev SMTP host/port.
- **Infra**: no changes to `src/infra/email.yaml` (Mailcatcher container already defined); `services:email:up`/`down` scripts already exist in `package.json`.
- **Consumers**: any future feature needing to send email (e.g. auth flows) will call the new service instead of implementing its own transport.
