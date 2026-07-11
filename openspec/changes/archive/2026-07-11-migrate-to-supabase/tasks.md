## 1. Prisma & connection config

- [x] 1.1 ~~Add `directUrl = env("DIRECT_URL")` to the `datasource db` block in `prisma/schema.prisma`~~ — **Prisma 7 removed `url`/`directUrl` from `schema.prisma` entirely.** Instead: `schema.prisma` keeps only `provider = "postgresql"`, and `prisma.config.ts`'s `datasource.url` is set to `process.env.DIRECT_URL ?? process.env.DATABASE_URL` (used by `migrate`/`db seed`/introspection only). See updated `design.md` §3.
- [x] 1.2 Confirmed `src/infra/database.ts` reads `DATABASE_URL` only (pooled, runtime connection) via `@prisma/adapter-pg` + `pg.Pool`, fully independent of `prisma.config.ts` — no code change needed.

## 2. Local dev environment (Supabase CLI)

- [x] 2.1 Ran `supabase start`. Default ports (`54321` API / `54322` DB) collided with another already-running local Supabase project (`wattapi`) on this machine, so this project's ports were moved in `supabase/config.toml`: API `54341`, DB `54342`, shadow `54340`, pooler `54349`, Studio `54343`, Inbucket `54344`, analytics `54347`. Local Postgres is reachable at `postgresql://postgres:postgres@127.0.0.1:54342/postgres`.
- [x] 2.2 Updated `.env.example`: removed `POSTGRES_*` docker vars, added `DATABASE_URL` and `DIRECT_URL` (both the local Supabase URL for dev; documented pooled-vs-direct split for production).
- [x] 2.3 Updated `package.json`: `services:up` → `supabase start && npm run prisma:migrate && npm run prisma:seed`.
- [x] 2.4 Updated `package.json`: `services:down` → `supabase stop`; removed the redundant `services:stop` script.
- [x] 2.5 Removed `db:wait` script and the `wait-on` step from `prisma:migrate` (now just `prisma migrate dev`).
- [x] 2.6 Verified `npm run prisma:migrate` (all 4 migrations applied) and `npm run prisma:seed` ("4 cursos, professor e aluno de teste...") both succeed end-to-end against the local Supabase Postgres. Note: required `npx prisma generate` first (client wasn't yet generated for the fresh checkout) and a local `.env` (gitignored, created from `.env.example`) for the CLI/dotenv to pick up `DATABASE_URL`/`DIRECT_URL`.
- [x] 2.7 Verified: `npm run build` compiles clean; `npm run dev` boots and serves `/login` (200) and redirects `/courses` (307, auth-gated) with no errors; a direct smoke test through `src/infra/database.ts` (`prisma.user.count()` / `prisma.course.count()`) returned `{"userCount":5,"courseCount":4}`, matching the seed output — confirms both migrate and the app's runtime pooled connection work against local Supabase Postgres.

## 3. Remove Docker Compose path

- [x] 3.1 Deleted `src/infra/compose.yaml`.
- [x] 3.2 Removed `wait-on` from `package.json` devDependencies (no longer referenced anywhere).
- [x] 3.3 Searched the repo for remaining `docker-compose`/`compose.yaml`/`POSTGRES_*` references and updated/removed them (`package.json` scripts, `.env.example`).

## 4. Production Supabase project

- [ ] 4.1 Create the hosted Supabase project for production (or confirm one already exists) matching the local Postgres major version (`17`).
- [ ] 4.2 Retrieve the production pooled connection string (Supavisor, port `6543`, `pgbouncer=true`) and direct connection string (port `5432`) from the Supabase dashboard.
- [ ] 4.3 Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) as environment variables in the Vercel project (production + preview as appropriate), alongside existing `GOAUTH_*` and `SESSION_SECRET` vars.
- [ ] 4.4 Run `npm run prisma:deploy` against the production project (using `DIRECT_URL`) to apply all existing migrations.
- [ ] 4.5 Validate the pooled `DATABASE_URL` works for runtime queries from a deployed environment (e.g., a Vercel preview deployment) — confirm no prepared-statement/pooling errors from `@prisma/adapter-pg`.

## 5. Documentation & cleanup

- [x] 5.1 Checked for README/setup docs referencing the old Docker-based local setup — `README.md` is empty (default template), no other project docs reference it. Nothing to update.
- [x] 5.2 Confirmed `.gitignore` coverage: root `.gitignore` already ignores `.env`; `supabase/.gitignore` (from `supabase init`) already ignores `.branches`, `.temp`, and `.env.*.local`. No gaps found.
