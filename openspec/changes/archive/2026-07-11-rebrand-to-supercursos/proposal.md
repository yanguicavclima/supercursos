## Why

This project is a fork of "WattLearnHouse" but the actual product being built is "Supercursos". The current codebase still ships WattLearnHouse's name, logo mark ("W"), favicon/app icons, and blue/gold color palette everywhere the brand is visible (browser tab, login screen, navbar, page titles, seed data). This creates a mismatched, confusing identity for a product that already has its own name and a defined color palette. The rebrand should happen now, before more UI is built on top of the old brand tokens.

## What Changes

- Replace all user-facing occurrences of "WattLearnHouse" / "WattLearn" with "Supercursos" (page titles/metadata, login screen, navbar logo text, seed/demo data emails).
- Replace `package.json` project name `wattlearn` with `supercursos`.
- Replace the logo mark letter "W" with "S" in `Logomark`, `icon.tsx` (favicon), and `apple-icon.tsx`, keeping the same shape/style (rounded square badge) so the symbol stays recognizable as the same kind of mark, just re-lettered and re-colored.
- Replace the brand color tokens in `globals.css` (`--brand-navy`, `--brand-gold`, `--brand-gold-dark`) with the new palette: navy blue `#000096`, red `#DB251D`, green `#049040`. Map these three colors onto the existing two-token brand system (navy → primary/background role, gold → accent role) plus introduce the third color where the design calls for a semantic accent (e.g. success/green, alert/red) rather than inventing unrelated new tokens.
- Update the favicon/app icon background and text colors to use the new palette instead of the old navy/white.
- **BREAKING**: CSS custom properties `--brand-gold` / `--brand-gold-dark` change semantic meaning (color values change from blue-ish gold to the new palette) — any inline style or component that assumed the old hex values must be visually re-checked, though the token names themselves are kept for backward compatibility with existing `bg-brand-gold`/`text-brand-navy` usages across ~15 files.

## Capabilities

### New Capabilities
- `brand-identity`: Defines the product's name, logo mark, favicon, and color palette as a single source of truth so all UI surfaces stay consistent.

### Modified Capabilities
(none — no existing spec in `openspec/specs/` governs branding/theming; this introduces the first spec for it)

## Impact

- **Affected code**: `src/app/globals.css` (color tokens), `src/app/icon.tsx`, `src/app/apple-icon.tsx` (favicon/app icons), `src/components/logomark.tsx` (logo mark), `src/app/layout.tsx` (page metadata title/description), `src/modules/courses/components/navbar.tsx`, `src/app/login/page.tsx`, `src/app/courses/page.tsx` (visible "WattLearn(House)" text), `package.json` / `package-lock.json` (project name), `prisma/seed.ts` (demo emails using `@wattlearn.dev`).
- **No API or database schema impact** — purely presentational/branding change.
- **No new dependencies.**
