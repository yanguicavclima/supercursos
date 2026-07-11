## 1. Brand Color Tokens

- [x] 1.1 In `src/app/globals.css`, update `--brand-navy` to `#000096`
- [x] 1.2 Update `--brand-gold` to `#DB251D` and `--brand-gold-dark` to a darker red (e.g. `#B01E18`)
- [x] 1.3 Add `--brand-navy-dark` update if needed for contexts using it (check current `-dark` usage)
- [x] 1.4 Add new `--brand-green: #049040` token and register it in `@theme inline` as `--color-brand-green`
- [x] 1.5 Spot-check `--primary`, `--secondary-foreground`, `--accent`, `--ring` (which reference `var(--brand-navy)` / `var(--brand-gold)`) still resolve sensibly with the new colors

## 2. Logo Mark and Icons

- [x] 2.1 In `src/components/logomark.tsx`, change the rendered letter from "W" to "S"
- [x] 2.2 In `src/app/icon.tsx`, change the letter to "S" and background color to `#000096` (brand navy)
- [x] 2.3 In `src/app/apple-icon.tsx`, change the letter to "S" and background color to `#000096` (brand navy)

## 3. Product Name Text

- [x] 3.1 In `src/app/layout.tsx`, update `metadata.title` and `metadata.description` from "WattLearnHouse" to "Supercursos"
- [x] 3.2 In `src/modules/courses/components/navbar.tsx`, replace the "WattLearn"/"House" split text with "Supercursos"
- [x] 3.3 In `src/app/login/page.tsx`, replace the "WattLearn"/"House" split text with "Supercursos"
- [x] 3.4 In `src/app/courses/page.tsx`, replace "WattLearnHouse." text with "Supercursos."

## 4. Project Metadata and Seed Data

- [x] 4.1 Update `package.json` `name` field from `wattlearn` to `supercursos`
- [x] 4.2 Regenerate `package-lock.json` via the package manager (e.g. `npm install`) so its `name` fields stay consistent — do not hand-edit
- [x] 4.3 In `prisma/seed.ts`, update demo emails from `@wattlearn.dev` to `@supercursos.dev`

## 5. Verification

- [x] 5.1 Run the dev server and visually confirm: browser tab favicon shows navy "S", login screen shows navy background with "Supercursos" and red accent, navbar shows "Supercursos" with correct colors
- [x] 5.2 Visually confirm course catalog, course detail, and quiz runner pages render the new red accent color correctly (progress bars, active states, badges)
- [x] 5.3 Confirm no remaining references to "WattLearn" or "wattlearn" in `src/`, `prisma/`, and `package.json` (search the codebase)
