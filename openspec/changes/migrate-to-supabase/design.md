## Context

The app (`wattlearn`, Next.js) uses Prisma 7 with the `@prisma/adapter-pg` driver adapter and a plain `pg.Pool` (`src/infra/database.ts`) against a single `DATABASE_URL`. Locally, Postgres runs in a bespoke `docker-compose` service (`src/infra/compose.yaml`) started by `npm run services:up`, which also waits for the port (`wait-on`) and runs `prisma migrate dev` + `prisma db seed`. There is currently no production database — production hosting is not yet defined. `supabase init` has already created `supabase/config.toml` (project id `supercursos`), which provisions a full local stack (Postgres on `54322`, Studio, Auth, Storage, Edge Functions, etc.) via `supabase start`, even though only the Postgres piece is in scope here.

Constraints:
- Auth stays custom (Google OAuth + `jose` JWT session cookies) — Supabase Auth is not adopted by this change.
- Prisma remains the ORM and migration tool — this is not a migration to `supabase db` / declarative SQL migrations.
- The app is deployed on Vercel (serverless), so production DB connections must tolerate many short-lived function invocations rather than a small number of long-lived ones.

## Goals / Non-Goals

**Goals:**
- Local development database is provisioned by the Supabase CLI (`supabase start`) instead of a hand-rolled `docker-compose` Postgres container.
- Prisma migrations (`migrate dev` / `migrate deploy` / seed) run unchanged in spirit, just pointed at Supabase-provisioned Postgres (local and hosted).
- Production has a defined path: a hosted Supabase project, reachable via a pooled connection string suitable for serverless, with migrations applied via a direct (non-pooled) connection.
- `package.json` scripts and `.env.example` reflect the new setup end-to-end.

**Non-Goals:**
- Adopting Supabase Auth, Storage, Realtime, or Edge Functions.
- Changing the Prisma schema/data model.
- Setting up CI/CD automation for running `prisma migrate deploy` on every deploy (this change only makes the manual/scripted path correct; automating it in Vercel build steps can be a follow-up).

## Decisions

### 1. Local dev DB: `supabase start` replaces `docker-compose`
`supabase start` already brings up Postgres (port `54322` per `supabase/config.toml`) plus Studio, matching the hosted environment's engine version (`major_version = 17`). This removes the need to hand-maintain `src/infra/compose.yaml` and keeps local Postgres behavior aligned with what Supabase runs in production.
- Alternative considered: keep `docker-compose` for Postgres only, ignore the rest of the Supabase local stack. Rejected — it duplicates what the Supabase CLI already gives us for free and drifts from the `supabase/` config that now exists in the repo.

### 2. Two connection strings: pooled `DATABASE_URL` + direct `DIRECT_URL`
Add `directUrl` to the Prisma `datasource` block. `DATABASE_URL` is the connection the app pool (`src/infra/database.ts`) uses at runtime; `DIRECT_URL` is used for `prisma migrate dev` / `migrate deploy` / `prisma db seed`, which need a direct (non-pooled) connection to run DDL and advisory locks reliably.
- **Local**: both point at the local Supabase Postgres (`postgres://postgres:postgres@127.0.0.1:54322/postgres`) — the local stack has no pooler in front by default (`[db.pooler] enabled = false`), so there's no meaningful pooled/direct distinction locally.
- **Production**: `DATABASE_URL` points at Supabase's Supavisor **transaction pooler** (port `6543`, `?pgbouncer=true`), sized for Vercel's many concurrent serverless invocations. `DIRECT_URL` points at the direct connection (port `5432`) for migrations only.
- Alternative considered: use only the pooled connection everywhere, including migrations. Rejected — transaction-mode pooling doesn't reliably support the session-level features (advisory locks, prepared statements) `prisma migrate` depends on; Supabase's own Prisma guide recommends the direct URL for migrations.

### 3. Connection URLs live in `prisma.config.ts`, not `schema.prisma`
This project is on Prisma 7, which **removed** `url`/`directUrl` from the `datasource` block in `schema.prisma` — connection strings for CLI commands (`migrate dev`/`deploy`, `db seed`, introspection) now live in `prisma.config.ts`'s `datasource.url`. `schema.prisma` keeps only `provider = "postgresql"`.

```ts
// prisma.config.ts
datasource: {
  url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
},
```

Critically, the generated `PrismaClient` used at runtime (`src/infra/database.ts`) does **not** read `prisma.config.ts`'s `datasource.url` at all — it's fully driven by the `@prisma/adapter-pg` driver adapter, which gets its connection string directly from `process.env.DATABASE_URL` via a plain `pg.Pool`. So the pooled/direct split still holds, it's just implemented as: CLI commands use `prisma.config.ts` → `DIRECT_URL`, and the app's adapter uses `DATABASE_URL` directly in code — no schema-level `directUrl` field exists in Prisma 7.

### 4. Scripts: drop Docker/`wait-on`, drive the Supabase CLI
- `services:up` → `supabase start && npm run prisma:migrate && npm run prisma:seed` (the CLI already blocks until healthy per `db.health_timeout`, so `db:wait`/`wait-on` is removed).
- `services:down` / `services:stop` → both collapse to `supabase stop` (the CLI has no separate "down vs stop" concept the way `docker-compose` did); keep both script names for muscle-memory but point them at the same command, or drop `services:stop` as a duplicate — decided: drop `services:stop`, keep `services:down` as the single "stop local stack" entrypoint, to avoid two names for one action.
- `prisma:migrate` → `prisma migrate dev` (unchanged), now implicitly targets `DATABASE_URL`/`DIRECT_URL` from `.env`.
- `prisma:deploy` → unchanged (`prisma migrate deploy`), used against production via `DIRECT_URL`.
- `prisma:seed` → unchanged.
- `postinstall` (`prisma generate`) → unchanged.

### 5. `.env.example` reflects Supabase local + production shape
Replace the `POSTGRES_*`/docker-only vars with:
- `DATABASE_URL` — local: direct local Postgres URL from `supabase start` output; production: Supavisor pooled URL from the Supabase dashboard.
- `DIRECT_URL` — local: same local Postgres URL; production: Supabase direct connection URL.
Existing `GOAUTH_*` and `SESSION_SECRET` vars are untouched.

### 6. Remove `src/infra/compose.yaml` and the Docker dependency for local Postgres
Once `supabase start` is validated as the local dev path, delete the compose file. `supabase` is already a devDependency, so no new dependency is introduced; `wait-on` becomes unused for the DB wait (confirm nothing else uses it before removing it from `package.json`).

## Risks / Trade-offs

- **[Risk]** Transaction-mode pooling (Supavisor, port 6543) can be incompatible with certain driver-level features (e.g., prepared statement reuse) used by `@prisma/adapter-pg`'s underlying `pg.Pool`. → **Mitigation**: verify the pooled connection works end-to-end against a real Supabase project during implementation (per Supabase's Prisma + driver adapters guide); fall back to Supavisor **session mode** (still pooled, but session-level semantics) for `DATABASE_URL` if transaction mode misbehaves.
- **[Risk]** Local `supabase start` spins up the full stack (Auth, Storage, Studio, Edge Functions), which is heavier than a single Postgres container and requires Docker regardless. → **Mitigation**: acceptable trade-off since Docker was already required for the old `docker-compose` setup; no new hard dependency introduced.
- **[Risk]** First production migration (`prisma migrate deploy` against a fresh hosted Supabase project) is a one-time manual step with no rollback tooling beyond Prisma's own migration history. → **Mitigation**: run it manually and verify against a Supabase branch/staging project before pointing production traffic at it; keep migrations additive where possible.
- **[Trade-off]** No CI/CD automation for `prisma migrate deploy` is introduced in this change — production migrations remain a manual command run from a developer machine or a follow-up deploy-hook change.

## Migration Plan

1. Update `prisma/schema.prisma` with `directUrl`; update `.env.example`.
2. Update `package.json` scripts (remove `db:wait`/`wait-on` usage, point `services:*` at the Supabase CLI).
3. Validate locally: `supabase start` → `npm run prisma:migrate` → `npm run prisma:seed` → app boots and reads/writes via `DATABASE_URL`.
4. Remove `src/infra/compose.yaml` and the now-unused `wait-on` dependency once local flow is confirmed.
5. Create the hosted Supabase project for production; capture pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) connection strings.
6. Set `DATABASE_URL` / `DIRECT_URL` (and existing `GOAUTH_*`, `SESSION_SECRET`) in Vercel project env vars.
7. Run `npm run prisma:deploy` against the hosted project to apply existing migrations, then deploy the app.

Rollback: since Postgres hosting is being introduced for the first time (no prior production DB), rollback for production is "don't cut traffic over" rather than reverting live data. Locally, rollback is `git revert` of the script/config changes plus restoring `src/infra/compose.yaml` from git history if needed.

## Open Questions

- Should `DATABASE_URL` in production use Supavisor **transaction** or **session** pooling mode? Decide based on validation in Risk #1 during implementation.
- Do we want a Vercel build-step hook to run `prisma migrate deploy` automatically on production deploys, or keep it manual? Left as a follow-up, not blocking this change.
