## Why

The project currently runs Postgres via a hand-rolled `docker-compose` service for local development and has no defined production database story. `supabase init` has already scaffolded a `supabase/` directory. Standardizing on Supabase as the Postgres provider for both development and production gives the project a managed, always-available database (dev and prod), a local CLI-driven Postgres that mirrors production, and a clear path to provision the production database without hand-managing a server.

## What Changes

- Replace the local `docker-compose` Postgres container (`src/infra/compose.yaml`) with the Supabase CLI local stack (`supabase start`) as the source of the development database.
- Update `package.json` scripts (`services:up`, `services:down`, `services:stop`, `db:wait`, `prisma:migrate`, `prisma:deploy`, `prisma:seed`) to drive the Supabase CLI instead of `docker-compose`, and keep Prisma as the ORM/migration tool pointed at the Supabase-provided Postgres.
- Update `.env.example` and `src/infra/database.ts` connection handling to reflect Supabase's connection string shapes (direct connection for migrations, pooled/PgBouncer connection for the app at runtime) for both local (`supabase start`) and hosted (Supabase project) Postgres.
- Document/prepare the production cutover: creating a hosted Supabase project, running `prisma migrate deploy` against it, and wiring `DATABASE_URL` (and pooled variant) via Vercel environment variables. **BREAKING**: `DATABASE_URL` format and required env vars change; the old `POSTGRES_*` / docker-only env vars are removed.
- Remove `src/infra/compose.yaml` and the `docker-compose` dependency on local Postgres once the Supabase CLI flow is validated.
- Auth (custom Google OAuth + JWT session cookies) and file/image URLs (`avatarUrl`, `coverImageUrl`) are unaffected — this change is scoped to the Postgres database only, not Supabase Auth or Supabase Storage.

## Capabilities

### New Capabilities
- `database-provisioning`: Defines how the project's Postgres database is provisioned, configured, and connected to across local development and production, using Supabase as the provider and Prisma as the ORM/migration tool.

### Modified Capabilities
(none — no existing spec covers database provisioning today)

## Impact

- **Scripts**: `package.json` (`services:up`, `services:down`, `services:stop`, `db:wait`, `prisma:migrate`, `prisma:deploy`, `prisma:seed`, `postinstall`).
- **Code**: `src/infra/database.ts` (Prisma `Pool`/`PrismaPg` connection config), `src/infra/compose.yaml` (removed).
- **Config**: `.env.example`, `supabase/config.toml`, `prisma/schema.prisma` (datasource remains `postgresql`, no model changes required).
- **Environments**: local development (via `supabase start`) and production (via a hosted Supabase project + Vercel env vars).
- **Dependencies**: drop reliance on Docker/`docker-compose` and `wait-on` for the DB; add reliance on the `supabase` CLI (already a devDependency).
