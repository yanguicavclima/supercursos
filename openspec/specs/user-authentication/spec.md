## Purpose

Authenticate users with email and password, tracking sessions server-side (DB-backed) instead of relying on stateless JWTs or third-party OAuth. A user may have at most one active session at a time; logging in from a new device invalidates the previous session, and sessions can be explicitly revoked via logout.

## Requirements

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

### Requirement: Email/Password Login
The system SHALL provide a login form, separate from the signup form, where an existing user authenticates with email and password. The system SHALL NOT reveal whether a failed login was due to an unknown email or an incorrect password.

#### Scenario: Successful login
- **WHEN** a user submits the login form with an email that matches an existing user and the correct password
- **THEN** the system verifies the password against the stored hash, creates a new session for that user, sets the session cookie, and redirects the user into the authenticated app

#### Scenario: Login with unknown email
- **WHEN** a user submits the login form with an email that does not match any existing user
- **THEN** the system rejects the login with a generic "invalid email or password" error and does not create a session

#### Scenario: Login with incorrect password
- **WHEN** a user submits the login form with an email that matches an existing user but an incorrect password
- **THEN** the system rejects the login with a generic "invalid email or password" error and does not create a session

### Requirement: Single Active Session Per User
The system SHALL persist active sessions in the database and SHALL allow at most one valid session per user at any time. When a user logs in successfully while a previous session exists for that user, the system SHALL invalidate the previous session as part of creating the new one.

#### Scenario: Login while a previous session exists
- **WHEN** a user who already has an active session logs in successfully from another browser or device
- **THEN** the system deletes the previous session record and creates a new session record for that login, so the previous session's cookie no longer authenticates any request

#### Scenario: Previously logged-in device makes a request after being superseded
- **WHEN** a request is made using a session cookie whose underlying session record has been deleted because the same user logged in elsewhere
- **THEN** the system treats the request as unauthenticated

### Requirement: Encrypted, Server-Checked Session Cookie
The system SHALL store the session identifier in an encrypted, httpOnly cookie. On every request that resolves the current user, the system SHALL both decrypt/verify the cookie and check the referenced session record in the database, treating the request as unauthenticated if either check fails.

#### Scenario: Valid encrypted cookie with a matching, unexpired session record
- **WHEN** a request includes a session cookie that decrypts successfully to a session id, and a non-expired session record with that id exists in the database
- **THEN** the system resolves the request's current user from that session's associated user

#### Scenario: Tampered or undecryptable cookie
- **WHEN** a request includes a session cookie that fails decryption/verification
- **THEN** the system treats the request as unauthenticated, regardless of whether a matching database row happens to exist

#### Scenario: Valid cookie referencing an expired session
- **WHEN** a request includes a session cookie that decrypts successfully, but the referenced session record's expiration timestamp has passed
- **THEN** the system treats the request as unauthenticated and removes the expired session record

#### Scenario: Valid cookie referencing a deleted session
- **WHEN** a request includes a session cookie that decrypts successfully, but no session record with that id exists in the database
- **THEN** the system treats the request as unauthenticated

### Requirement: Logout
The system SHALL allow an authenticated user to log out, which invalidates their session server-side and clears the session cookie.

#### Scenario: User logs out
- **WHEN** an authenticated user triggers logout
- **THEN** the system deletes that user's session record from the database and clears the session cookie from the response
