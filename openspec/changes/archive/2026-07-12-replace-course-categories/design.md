## Context

`COURSE_CATEGORIES` (`src/modules/courses/categories.ts`) is a hardcoded `as const` string tuple used to populate the category `<select>` in both course forms (`course-create-form.tsx`, `course-metadata-form.tsx`). The `Course.category` column is a plain `String` in Postgres (`prisma/schema.prisma:50`) — there is no DB enum or check constraint, so any string is technically valid at the persistence layer; `COURSE_CATEGORIES` is only enforced at the UI layer.

The course catalog (`course-catalog.tsx`) does **not** read `COURSE_CATEGORIES` — per the existing `course-learning-player` spec requirement, it derives the filter options from the distinct `category` values actually present in the loaded courses (`Array.from(new Set(courses.map(c => c.category)))`), rendered today as a row of `FilterChip` buttons. With 6 categories instead of 4, plus "Todas categorias", that's 7 chips wrapping across multiple lines on mobile — the user asked to replace this chip row with a dropdown.

Seed data (`prisma/seed.ts`) hardcodes `category: "Elétrica"` / `"Automação"` on 4 courses. These values won't exist in the new `COURSE_CATEGORIES` list, so authors editing those seeded courses would see a form with no matching option selected.

## Goals / Non-Goals

**Goals:**
- Replace the 4 existing category values with the 6 new ones in the single source of truth (`categories.ts`).
- Keep seed data consistent with the new category list so the demo/dev dataset doesn't reference retired categories.
- Replace the catalog's category filter UI from a `FilterChip` button row to a `Select` dropdown, reusing the existing `@/components/ui/select` component already used by the course forms (visual consistency, no new dependency).

**Non-Goals:**
- No database migration — `category` stays a free-text `String` column; no enum/check constraint is introduced.
- No backfill/rename of existing production `Course.category` values that used the old categories. They keep displaying as free text (e.g. a course card still shows "Elétrica") until a teacher edits that course and picks a new category from the updated list.
- No change to the `course-learning-player` filter *logic* (still category + level + text search, still derived from distinct values) — only the category filter's presentation changes from buttons to a dropdown. Level filter and search input are untouched.

## Decisions

- **Single source of truth stays `categories.ts`.** Just swap the 4 string literals for the 6 new ones. `isCourseCategory` and the exported type continue to work unchanged since they're derived from the array.
- **Reuse `@/components/ui/select` for the catalog filter**, rather than introducing a new combobox/dropdown component. It's already styled and used by both course forms, so this keeps the dropdown visually consistent across the app. The catalog's dropdown options continue to come from `categories` (derived from distinct course values, per spec), not from the `COURSE_CATEGORIES` constant — this preserves the existing `course-learning-player` requirement wording ("não de uma lista fixa no código") unchanged.
- **`FilterChip` component is removed** from `course-catalog.tsx` since after the swap it has no remaining usage (only the category filter used it).
- **Seed course content is fully rewritten**, not just relabeled. The 4 existing seed courses are all electrical/industrial-automation topics (instalações elétricas, CLP, fotovoltaica, NR-10) with no genuine fit to any of the 6 new educational categories — relabeling `category` alone would produce incoherent demo data (e.g. a CLP automation course tagged "BNCC"). Each course is replaced with an education-themed course mapped to a distinct new category (Língua Portuguesa, BNCC, Redação, Legislação Educacional — chosen so `Legislação Educacional` mirrors the old NR-10 course's "norms/procedures" shape), keeping the same module/lesson/quiz **counts and correctness pattern** as the original so the hand-authored progress simulation in `seed.ts main()` (which lesson/quiz-attempt indices produce "completed", "in progress", "quiz failed then passed", etc.) keeps working without changes to that logic.
- **No migration script for existing production rows.** Given `category` is unconstrained free text and this is a small internal platform, silently changing historical data is riskier than leaving old values visibly as-is until edited. This is called out as a known trade-off below.

## Risks / Trade-offs

- [Existing production courses keep showing retired category names ("Elétrica", "Automação", etc.) indefinitely if never re-edited] → Acceptable per proposal; not in scope. Can be revisited as a follow-up data-cleanup change if needed.
- [Dropdown requires an explicit click to see all options, unlike chips which showed everything at a glance] → Acceptable UX trade-off given 6+1 options no longer fit comfortably as a chip row, especially on mobile.

## Migration Plan

1. Update `COURSE_CATEGORIES` in `categories.ts`.
2. Update `prisma/seed.ts` category values to new categories; re-run `prisma db seed` in dev to refresh local data (no prod migration).
3. Update `course-catalog.tsx` filter markup to use `Select`; remove now-unused `FilterChip`.
4. No rollback concerns beyond reverting the commit — no schema/migration changes are involved.

## Open Questions

None.
