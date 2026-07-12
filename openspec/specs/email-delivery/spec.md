## Purpose

Send transactional email (e.g. verification, notifications) from the application through a single entry point, without call sites needing to know which provider is active. In development, mail is sent via plain SMTP to a local Mailcatcher container; in production, mail is sent via Resend's SMTP relay.

## Requirements

### Requirement: Send transactional email
The system SHALL provide a single email-sending entry point (`sendEmail`) that application code calls to send transactional email, regardless of the current environment.

#### Scenario: Sending an email
- **WHEN** application code calls `sendEmail` with a recipient, subject, and body
- **THEN** the system delivers the message through the environment's configured transport and resolves once the message is accepted by that transport

#### Scenario: Transport failure
- **WHEN** the underlying SMTP transport rejects or fails to deliver a message
- **THEN** `sendEmail` rejects/throws with the underlying error rather than silently discarding the message

### Requirement: Environment-based transport selection
The system SHALL select its email transport based on `NODE_ENV`, without requiring callers to know which provider is active.

#### Scenario: Development environment
- **WHEN** `NODE_ENV` is not `production`
- **THEN** the system sends email via plain SMTP to the local Mailcatcher container defined in `src/infra/email.yaml` (default host `localhost`, port `1025`, no authentication)

#### Scenario: Production environment
- **WHEN** `NODE_ENV` is `production`
- **THEN** the system sends email via Resend's SMTP relay, authenticated using the `RESEND_API_KEY` environment variable

### Requirement: Required production configuration is validated
The system SHALL fail loudly if production email configuration is missing, rather than falling back to development defaults or dropping the message.

#### Scenario: Missing Resend API key in production
- **WHEN** `NODE_ENV` is `production` and `RESEND_API_KEY` or `EMAIL_FROM` is not set
- **THEN** the system throws a clear configuration error when a send is attempted, identifying which variable is missing
