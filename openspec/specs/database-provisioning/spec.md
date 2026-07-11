## Purpose

Defines how the project's Postgres database is provisioned, configured, and connected to across local development and production, using Supabase as the provider and Prisma as the ORM/migration tool.

## Requirements

### Requirement: Local development database runs on the Supabase CLI
The local development Postgres database SHALL be provisioned and started via the Supabase CLI (`supabase start`) rather than a project-specific `docker-compose` service. The Prisma schema, migrations, and seed script SHALL run against this local Supabase-provisioned Postgres without modification to their logic.

#### Scenario: Developer starts local services
- **WHEN** a developer runs `npm run services:up`
- **THEN** the Supabase CLI local stack starts (including Postgres), Prisma migrations are applied against it, and the seed script runs successfully

#### Scenario: Developer stops local services
- **WHEN** a developer runs `npm run services:down`
- **THEN** the local Supabase stack stops and no orphaned `docker-compose`-managed Postgres container is required or referenced

### Requirement: Database connection configuration supports pooled and direct URLs
The application SHALL read a pooled connection string (`DATABASE_URL`) for runtime queries and a direct connection string (`DIRECT_URL`) for schema migrations, both configurable independently, so that production can route runtime traffic through a connection pooler while migrations use a direct connection.

#### Scenario: Application connects using the pooled URL
- **WHEN** the Next.js application initializes its Prisma client (`src/infra/database.ts`)
- **THEN** it establishes its connection pool using `DATABASE_URL`

#### Scenario: Migrations run using the direct URL
- **WHEN** `prisma migrate dev`, `prisma migrate deploy`, or `prisma db seed` is executed
- **THEN** Prisma connects using `DIRECT_URL` to apply schema changes

### Requirement: Production database is a hosted Supabase project
The production environment SHALL use a hosted Supabase Postgres project as its database, with connection strings supplied via environment variables (not committed to the repository) and migrations applied explicitly via `prisma migrate deploy` before the application relies on schema changes.

#### Scenario: Deploying a schema change to production
- **WHEN** a developer runs the production migration command against the hosted Supabase project's `DIRECT_URL`
- **THEN** the pending Prisma migrations are applied to the production database before the updated application code depends on them

#### Scenario: Production environment variables are not hardcoded
- **WHEN** the application runs in production
- **THEN** `DATABASE_URL` and `DIRECT_URL` are supplied via the hosting platform's environment variable configuration, and no production connection string appears in source control
