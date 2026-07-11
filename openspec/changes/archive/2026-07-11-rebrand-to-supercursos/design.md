## Context

The app was forked from "WattLearnHouse" and still carries that product's identity: a navy (`#23242d`) + blue-gold (`#0a92ec`/`#2d53a2`) palette, a "W" logo mark reused for both the in-app `Logomark` component and the generated favicon/apple-icon (`src/app/icon.tsx`, `src/app/apple-icon.tsx`), and the literal string "WattLearnHouse"/"WattLearn" in page metadata, the login screen, and the navbar. The favicon and apple-icon are generated at request time via `next/og`'s `ImageResponse` (no static image asset to swap — the icon is defined in code).

The new palette provided by the user is:
- Navy blue `#000096`
- Red `#DB251D`
- Green `#049040`

The existing brand system in `globals.css` only has two semantic slots (`--brand-navy`, `--brand-gold` + a `-dark` variant of gold), used across ~15 components for primary UI chrome (headers, active nav states, progress bars, quiz option highlighting) and one accent color (progress/highlight/CTA accents). We need to fit a 3-color palette into this without a large-scale rewrite of every `bg-brand-gold`/`text-brand-navy` call site.

## Goals / Non-Goals

**Goals:**
- Swap the product name everywhere it's user-visible to "Supercursos".
- Re-letter the logo mark and favicon from "W" to "S", keeping the same badge shape/component so the visual language (rounded-square monogram) is unchanged.
- Apply the new navy/red/green palette to the brand tokens and icons.
- Keep the change mechanical and low-risk: reuse existing token names (`--brand-navy`, `--brand-gold`, `--brand-gold-dark`) so all ~15 existing call sites keep working without touching every file.

**Non-Goals:**
- Redesigning layout, spacing, typography, or component structure.
- Introducing a full new design-token system (e.g. renaming `brand-gold` to `brand-accent`) — out of scope for this rebrand; a future change can rename tokens if desired.
- Changing the login page's dedicated dark background treatment beyond swapping the color value it references.
- Producing a vector/SVG logo asset — the mark stays code-generated (JSX + `ImageResponse`), consistent with current implementation.

## Decisions

**1. Map the 3-color palette onto the existing 2-slot token system, adding one new token instead of renaming.**
- `--brand-navy` → `#000096` (new navy). This is the dominant chrome color (headers, active states, primary CTAs) — same role the old navy played.
- `--brand-gold` → `#DB251D` (red). This keeps the "accent" role (progress highlights, active quiz options, CTA text) that gold used to play, just recolored per the provided palette mapping (blue→navy, red is the closest role match to the old single accent since it's used far more than a tertiary color would be).
- `--brand-gold-dark` → a darker shade of the same red (`#B01E18`, ~15% darker) for the existing `-dark` usages (badge backgrounds like `text-brand-gold-dark` on `bg-brand-gold/10` chips), preserving the "solid text on tinted background" contrast pattern already in use.
- New token `--brand-green: #049040` added for the one existing case that is semantically "success" (`course.progressPercent === 100 ? "bg-emerald-500" : "bg-brand-gold"` pattern) — left as-is using Tailwind's `emerald-500` since that's an unrelated ad-hoc color, not a brand token. No new component is forced to consume green in this change; the token is added to `globals.css`/`@theme inline` so the palette is available for future use, per the proposal's "introduce the third color where the design calls for it" framing, but is not force-fit into an existing call site that doesn't need it.

  *Alternative considered*: rename tokens to `--brand-primary`/`--brand-accent`/`--brand-success` for clearer semantics. Rejected for this change — it would require touching all ~15 files instead of 4-5, expanding blast radius for a purely cosmetic rebrand. Left as an open question below.

**2. Logo mark stays a code-generated monogram, letter swapped W → S.**
`Logomark` (`src/components/logomark.tsx`), `icon.tsx`, and `apple-icon.tsx` all render a single bold letter centered in a colored badge. Swapping the letter and re-coloring the badge background/text to the new palette satisfies "símbolo parecido, trocando o W por um S" without introducing an SVG pipeline or new asset files.

**3. Favicon/apple-icon background changes from neutral dark (`#23242d`) to the new brand navy (`#000096`).**
Keeps the favicon legible (white "S" on solid navy) and visually ties the browser tab icon to the in-app logomark, which will use the same navy background.

**4. Text replacement is literal find-and-replace of "WattLearn"/"WattLearnHouse" → "Supercursos", not a generic i18n/config-driven brand name.**
The app doesn't currently have a centralized "app name" constant — the string is hardcoded in 4 places (`layout.tsx` metadata, `navbar.tsx`, `login/page.tsx`, `courses/page.tsx`). Given the small number of occurrences, direct replacement is simpler than introducing a new `APP_NAME` constant/config module. This is noted as an open question in case the user wants a single source of truth going forward.

## Risks / Trade-offs

- [Reusing `brand-gold` token name for a red color is semantically confusing to future readers] → Mitigated by scope: this change only touches color values, not names; a follow-up rename is called out as an open question rather than silently left as tech debt.
- [Contrast/accessibility of new colors against existing backgrounds isn't verified] → Navy `#000096` and red `#DB251D` are both dark/saturated enough to pass typical WCAG AA contrast against white text (used in nav/badges); spot-check visually after implementation, particularly `text-brand-gold` on `bg-muted`/white contexts.
- [`prisma/seed.ts` demo emails use `@wattlearn.dev`] → These are seed/demo data only (not a real domain), updating them to `@supercursos.dev` is safe and has no runtime impact beyond local dev seeding.
- [`package.json`/`package-lock.json` name change] → Package name isn't published, so renaming `wattlearn` → `supercursos` in `package.json` has no external impact; `package-lock.json`'s root `name`/`packages[""].name` fields should be regenerated by running the package manager rather than hand-edited, to avoid lockfile drift.

## Migration Plan

1. Update `globals.css` brand token values (and add `--brand-green`).
2. Update `icon.tsx` / `apple-icon.tsx` letter + colors.
3. Update `logomark.tsx` letter.
4. Replace "WattLearn"/"WattLearnHouse" text in `layout.tsx`, `navbar.tsx`, `login/page.tsx`, `courses/page.tsx`.
5. Update `package.json` name field; regenerate `package-lock.json` via the package manager (not hand-edited).
6. Update `prisma/seed.ts` demo emails.
7. Visually spot-check: browser tab favicon, login screen, navbar, course pages, quiz runner (uses `brand-gold` for highlighting) in a running dev server.

No database/API migration is involved; this is purely static/presentational, so no rollback plan beyond reverting the commit is needed.

## Open Questions

- Should `--brand-gold`/`--brand-gold-dark` be renamed to something palette-neutral (e.g. `--brand-accent`) in a follow-up change, now that "gold" no longer describes the color? Left as-is here to keep this change mechanical.
- Should the app name become a single exported constant (e.g. `src/lib/constants.ts` → `APP_NAME = "Supercursos"`) instead of 4 hardcoded literals, to prevent future drift? Not done here since it's a small, fixed number of call sites.
