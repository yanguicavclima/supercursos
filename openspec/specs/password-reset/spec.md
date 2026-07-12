## Purpose

Let a user who cannot log in regain access to their account via a time-limited, single-use link emailed to their registered address, without ever revealing which emails are registered. Completing a reset invalidates the user's existing session, consistent with the single-active-session model in [[user-authentication]].

## Requirements

### Requirement: Request Password Reset
The system SHALL provide a form where a user who cannot log in submits their email to request a password reset link. The system SHALL respond identically whether or not the submitted email belongs to a registered user, so the response never reveals which emails are registered.

#### Scenario: Request for a registered email
- **WHEN** a visitor submits the forgot-password form with an email that matches an existing user
- **THEN** the system creates a single-use, time-limited reset token for that user, emails a reset link containing the token to that address, and shows a generic confirmation message

#### Scenario: Request for an unregistered email
- **WHEN** a visitor submits the forgot-password form with an email that does not match any existing user
- **THEN** the system creates no token, sends no email, and shows the same generic confirmation message shown for a registered email

### Requirement: Reset Token Is Single-Use and Time-Limited
The system SHALL store password reset tokens as a salted hash (never the raw token), SHALL reject a token once it has expired, and SHALL reject a token once it has already been used to reset a password.

#### Scenario: Valid, unused, unexpired token
- **WHEN** a user submits the reset-password form with a token that matches an unexpired, unused reset token record
- **THEN** the system accepts the token and allows the password to be set

#### Scenario: Expired token
- **WHEN** a user submits the reset-password form with a token whose reset token record has passed its expiration time
- **THEN** the system rejects the reset with an error indicating the link has expired, and does not change the password

#### Scenario: Already-used token
- **WHEN** a user submits the reset-password form with a token that has already been consumed by a previous successful reset
- **THEN** the system rejects the reset with an error, and does not change the password

#### Scenario: Unknown or malformed token
- **WHEN** a user submits the reset-password form with a token that does not match any stored reset token record
- **THEN** the system rejects the reset with a generic error, without revealing whether any token ever existed for that value

### Requirement: Complete Password Reset
The system SHALL allow a user with a valid reset token to set a new password meeting the same minimum length policy as signup. On success, the system SHALL mark the token as used, update the user's password hash, and invalidate any existing session for that user.

#### Scenario: Successful password reset
- **WHEN** a user submits the reset-password form with a valid token and a new password meeting the minimum length policy
- **THEN** the system hashes and stores the new password, marks the reset token as used, deletes any existing session for that user, and redirects to the login page with a success message

#### Scenario: Reset with a weak new password
- **WHEN** a user submits the reset-password form with a valid token but a new password shorter than the minimum length policy
- **THEN** the system rejects the reset with a validation error and does not change the password or consume the token

### Requirement: Forgot Password Entry Point
The system SHALL provide a visible link to the password reset request form from the login page.

#### Scenario: User cannot remember their password
- **WHEN** a visitor views the login page
- **THEN** a "Forgot password?" link is present that navigates to the password reset request form
