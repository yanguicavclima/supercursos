## MODIFIED Requirements

### Requirement: Email/Password Signup
The system SHALL allow a new user to create an account by submitting name, email, and password on a dedicated signup form, separate from the login form. The system SHALL reject signup if the email is already registered, and SHALL never store the raw password — only a salted hash. Every new user created through this signup flow SHALL be assigned `role: spectator`.

#### Scenario: Successful signup
- **WHEN** a visitor submits the signup form with a name, an email not already registered, and a password meeting the minimum length policy
- **THEN** the system creates a new `User` with `role: spectator` and a hashed password, creates a new session for that user, sets the session cookie, and redirects the user into the authenticated app

#### Scenario: Signup with an already-registered email
- **WHEN** a visitor submits the signup form with an email that already belongs to an existing user
- **THEN** the system rejects the signup with a validation error and does not create a new user or session

#### Scenario: Signup with a weak password
- **WHEN** a visitor submits the signup form with a password shorter than the minimum length policy
- **THEN** the system rejects the signup with a validation error and does not create a new user or session
