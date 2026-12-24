---
date: 2026-12-23T22:29:00+01:00
researcher: Antigravity
git_commit: a505fb165487fdab81768b6006edb67394642238
branch: main
repository: Michal3run/mvp-pomostretch
topic: "Full codebase inventory for bilingual Polish + English support (i18n-pl-en)"
tags: [research, codebase, i18n, astro-ssr, react-islands, supabase, exercises, playwright, vitest]
status: complete
last_updated: 2026-12-23
last_updated_by: Antigravity
---

# Research: Full Codebase Inventory for Bilingual Polish + English Support (i18n-pl-en)

**Date**: 2026-12-23T22:29:00+01:00
**Researcher**: Antigravity
**Git Commit**: `a505fb165487fdab81768b6006edb67394642238`
**Branch**: `main`
**Repository**: `Michal3run/mvp-pomostretch`

## Research Question

Inventory all UI copy & Astro/React island contracts, routing/middleware/API/keyword contracts, the 73-exercise Supabase catalog + fallback + legacy `break_session` data, and all unit/E2E tests & CI configs required to plan full bilingual Polish + English (`pl` / `en`) support per `context/changes/i18n-pl-en/frame.md`.

## Summary

- **UI & Islands (23 files):** Hardcoded Polish strings live inline across 11 `.astro` files, 9 `.tsx` files, and 3 UI-coupled `.ts` modules (`useExerciseSequence.ts`, `auth-errors.ts`, `config-status.ts`), with zero i18n infrastructure, a hardcoded `<html lang="en">` mismatch (`Layout.astro:14`), hardcoded `toLocaleString("pl-PL")` (`HistoryList.tsx:97`), a Polish pluralization rule in `SignUpForm.tsx:85`, 6 `alert()`/`confirm()` dialogs, and 6 independent React islands (`InfoButton` uses `client:only="react"`, 5 others use `client:load`).
- **Routing, Middleware & APIs (7 endpoints):** `astro.config.mjs` runs `output: "server"` on Cloudflare Workers with no `i18n` config; `src/middleware.ts` checks flat `PROTECTED_ROUTES` and redirects unauthenticated users to `/auth/signin`. There are 13+ root-relative redirects/navigations, making server-resolved locale via cookie + `Accept-Language` + `?lang=` query override (stored on `context.locals.locale`) vastly cleaner and safer than URL-prefix routing (`/en/...`).
- **Database, 73 Exercises & Quick-Pick Persistence:** `public.exercise` has **73 surviving Polish-only rows** (`25 + 10 + 38` across 3 seed migrations, `UNIQUE (name)` on Polish `name`), **0/73** English descriptions (`exercises-seed.json` is unused at runtime and has `name_en` for only `#1–#25`), plus 7 Polish rows in `FALLBACK_EXERCISE_CATALOG`. Quick-picks currently submit localized Polish labels verbatim into `break_session.input_value` (which has **no CHECK/enum constraint**), and `BODY_AREA_KEYWORD_MAP.random` lacks `"surprise"`.
- **Tests & CI:** `playwright.config.ts` and `.github/workflows/ci.yml` do not set a browser locale, so CI Chromium sends `Accept-Language: en-US,en;q=0.9`. Enabling browser-language auto-detection will immediately break 3 of 4 E2E specs (`landing-page.spec.ts`, `break-input.spec.ts`, `us-01.spec.ts`) unless Playwright locale configuration and bilingual E2E specs are planned alongside the feature. The next free Risk ID in `context/foundation/test-plan.md` is **`R-15`**.

---

## Detailed Findings

### 1. UI Copy, Interpolations & Astro/React Island Contracts

#### Island Hydration & Props Matrix

| File                                                                                                                                                                                      | Kind               | Current Props                                           | Hydration / Mount Site                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`src/layouts/Layout.astro`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/layouts/Layout.astro#L6-L14)                                 | Astro layout       | `{ title?: string }` (default `"10x Astro Starter"`)    | Wraps all pages; hardcodes `<html lang="en">` (`:14`)                          |
| [`src/components/Topbar.astro`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/Topbar.astro#L1-L40)                           | Astro component    | _(none — reads `Astro.locals.user`)_                    | Used in `dashboard.astro`, `history.astro`, `Welcome.astro`                    |
| [`src/components/Welcome.astro`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/Welcome.astro#L1-L10)                         | Astro component    | _(none — reads `Astro.locals.user`)_                    | Used in `index.astro`                                                          |
| [`src/components/PomodoroTimer.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/PomodoroTimer.tsx#L10)                    | React island       | _(none)_                                                | `dashboard.astro:15` — **`client:load`**                                       |
| [`src/components/ExerciseSequence.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/ExerciseSequence.tsx#L10-L13)          | React island       | `{ breakInput: BreakInputCookie; catalog: Exercise[] }` | `exercise-sequence.astro:36` — **`client:load`**                               |
| [`src/components/SequenceCompletedCard.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/SequenceCompletedCard.tsx#L6-L15) | React child        | Counts, idle timer state, handlers                      | Child of `ExerciseSequence.tsx:53`                                             |
| [`src/components/HistoryList.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/HistoryList.tsx#L17-L19)                    | React island       | `{ initialSessions: BreakSessionItem[] }`               | `history.astro:43` — **`client:load`**                                         |
| [`src/components/InfoButton.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/InfoButton.tsx#L12)                          | React island       | _(none)_                                                | `Topbar.astro:25,38` — **`client:only="react"`** (both auth & unauth branches) |
| [`src/components/auth/SignInForm.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/auth/SignInForm.tsx#L9-L11)             | React island       | `{ serverError?: string \| null }`                      | `auth/signin.astro:16` — **`client:load`**                                     |
| [`src/components/auth/SignUpForm.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/auth/SignUpForm.tsx#L11-L13)            | React island       | `{ serverError?: string \| null }`                      | `auth/signup.astro:16` — **`client:load`**                                     |
| [`src/components/auth/PasswordToggle.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/auth/PasswordToggle.tsx#L3-L14)     | React child        | `{ visible: boolean; onToggle: () => void }`            | Hardcoded EN `aria-label` (`:14`)                                              |
| [`src/components/ui/dialog.tsx`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/ui/dialog.tsx#L42-L98)                        | React UI primitive | `showCloseButton?: boolean`                             | Hardcoded EN `"Close"` sr-only (`:63`) & button (`:98`)                        |

_(Zero hardcoded strings in `Banner.astro`, `LibBadge.astro`, `FormField.tsx`, `ServerError.tsx`, `SubmitButton.tsx`, `button.tsx`, `card.tsx`, `label.tsx`, `textarea.tsx`.)_

#### UI String Footprint by File (23 Files)

- **Astro layouts & components (3):**
  - `src/layouts/Layout.astro`: `:10` default title, `:14` `<html lang="en">`, `:25` `"Uwaga:"`, `:30` fallback `"Dokumentacja"`.
  - `src/components/Topbar.astro`: 6 strings (`:15,18,22,30,33,36` — `Dashboard`, `Historia`, `Wyloguj się`, `Niezalogowany`, `Zaloguj się`, `Zarejestruj się`); hosts `<InfoButton client:only="react" />` (`:25,38`); ideal home for the PL/EN language switcher.
  - `src/components/Welcome.astro`: ~31 strings (`:38-130` Hero/chips/CTAs, `:141-228` 3-step loop, `:237-327` 4 feature cards, `:339-346` footer with `{new Date().getFullYear()}`).
- **Astro pages (8):**
  - `src/pages/index.astro:6` (1 string — page `<title>`).
  - `src/pages/dashboard.astro:7` (1 string — `"Dashboard"`).
  - `src/pages/break-input.astro`: 13 visible strings (`:12,18-19,29-84,90,97,101,108`) + `{error}` from `?error=` (`:22`). Static Astro form (no `client:*`).
  - `src/pages/exercise-sequence.astro:34` (1 string — page `<title>`).
  - `src/pages/history.astro`: 4 strings (`:25,32-33,39` — note existing typo `"odbyłymi"` at `:33`, fix to `"odbytymi"` in PL).
  - `src/pages/auth/signin.astro`: 4 strings (`:8,14,18`).
  - `src/pages/auth/signup.astro`: 4 strings (`:8,14,18`).
  - `src/pages/auth/success.astro`: 3 strings (`:6-8` — heading, description, linkText).
- **React islands & UI components (9):**
  - `src/components/PomodoroTimer.tsx`: ~16 strings (`:48,62,119,129` `document.title` incl. `"(00:00) Przerwa!"`, `:147,153,162,166,173,179,181,183,188` `window.confirm`, `:196,203-204,208,211`). Uses L18 `isMounted` guard (`:15-28`).
  - `src/components/ExerciseSequence.tsx`: 6 static UI strings (`:45` `"Ładowanie..."`, `:71` `Ćwiczenie {n} z {total}`, `:85,102,116,126`) + dynamic `currentExercise.name` / `description`.
  - `src/components/SequenceCompletedCard.tsx`: 11 strings (`:30-31,36,40,44,50-51,65,81,94,102`).
  - `src/components/HistoryList.tsx`: ~19 strings (`:51,54,61,70,73` `alert`/`confirm`, `:82-83,88,129,143-144,156,166,176,182,190`), hardcoded `toLocaleString("pl-PL", ...)` (`:97-103`, **no `isMounted` guard** — TZ/locale hydration surface), raw `{session.input_value}` & `({session.input_kind})` (`:116-117`), raw `#{tag}` (`:137`).
  - `src/components/InfoButton.tsx`: ~15 strings/rich segments (`:19,27-68`, incl. `"Zaskocz mnie"` `:59` and `"Dla oceniających MVP"` `:64`).
  - `src/components/auth/SignInForm.tsx`: 9 strings (`:29,31,34,64,70,77,84,99-100`) + `translateAuthError(serverError)` (`:97`).
  - `src/components/auth/SignUpForm.tsx`: 15 strings (`:37,39,43,45,49,51,85,93,99,106,113,130,137,152-153`) + `translateAuthError(serverError)` (`:150`). **Pluralization needed at `:85`**: `jeszcze {N} znaków` (PL: `1 znak`, `2–4 znaki`, `5 znaków`; EN: `1 more character` vs `{n} more characters`).
  - `src/components/auth/PasswordToggle.tsx:14` (2 EN strings — `aria-label`).
  - `src/components/ui/dialog.tsx:63,98` (2 EN strings — `"Close"`).
- **UI-coupled TS modules (3):**
  - `src/components/hooks/useExerciseSequence.ts:103` — `input_value: breakInput.value || "Przerwa"`.
  - `src/lib/auth-errors.ts:1-12` — Polish-only `translateAuthError(rawError)` (called by `SignInForm.tsx:97`, `SignUpForm.tsx:150`, `auth-errors.test.ts`).
  - `src/lib/config-status.ts:11-21` — Module-level static constants `configStatuses` / `missingConfigs` with hardcoded Polish `message` (`:15`) and `docsLabel` (`:17`), called only by `Layout.astro:23-36`.

---

### 2. Routing, Middleware, Cookies, APIs & Keyword Parser

#### Middleware & Runtime (`astro.config.mjs`, `src/middleware.ts`, `src/env.d.ts`)

- [`astro.config.mjs:11-16`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/astro.config.mjs#L11-L16): `output: "server"`, `adapter: cloudflare()`, `integrations: [react(), sitemap()]`.
- [`src/env.d.ts:1-6`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/env.d.ts#L1-L6): `App.Locals` currently declares only `user` and `supabase` — needs `locale: Locale`.
- [`src/middleware.ts:4-26`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/middleware.ts#L4-L26):
  - `PROTECTED_ROUTES = ["/dashboard", "/break-input", "/exercise-sequence", "/history"]` (`:4`), matched via `pathname.startsWith(route)` (`:19`).
  - Unauthenticated redirect `context.redirect("/auth/signin")` (`:21`) drops query params — so `?lang=en` override MUST be parsed and persisted into a locale cookie in middleware **before** the auth redirect!
  - Redundant auth guard at `src/pages/history.astro:8-11`.

#### API Endpoints Inventory (`src/pages/api/**`)

| Endpoint                                                                                                                                                                     | Method            | Auth                                          | Error Format & Language                                                                                                    | Cookie / Redirect Behavior                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`/api/break-input`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/break-input.ts#L8-L75)                        | `POST`            | `context.locals.user` → `401 JSON` (`:25-30`) | Zod refine message `"Wybierz opcję lub wpisz własną"` (`:20`) → `302 /break-input?error=...` (`:40`) (**PL raw sentence**) | Writes `pomostretch.break_input` (`httpOnly`, `sameSite: "lax"`, `secure: import.meta.env.PROD`, `maxAge: 1800`, `:66-72`); redirects `302 /exercise-sequence` (`:74`) |
| [`/api/clear-break-cookie`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/clear-break-cookie.ts#L5-L18)          | `POST`            | None                                          | None                                                                                                                       | Deletes `pomostretch.break_input` (`:6-11`); returns `200 { success: true }`                                                                                           |
| [`/api/auth/signin`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/auth/signin.ts#L6-L26)                        | `POST`            | Public                                        | EN keys via `302 /auth/signin?error=...` (`:12,17,22`)                                                                     | Sets Supabase cookies; `302 /dashboard` (`:25`)                                                                                                                        |
| [`/api/auth/signup`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/auth/signup.ts#L6-L22)                        | `POST`            | Public                                        | EN keys via `302 /auth/signup?error=...` (`:13,18`)                                                                        | Sets Supabase cookies; `302 /auth/success` (`:21`)                                                                                                                     |
| [`/api/auth/signout`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/auth/signout.ts#L6-L12)                      | `POST`            | Public                                        | None                                                                                                                       | Clears Supabase cookies; `302 /` (`:11`)                                                                                                                               |
| [`/api/session-history`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/session-history/index.ts#L6-L125)         | `GET`, `POST`     | `context.locals.user` → `401 JSON`            | **EN JSON** (`Unauthorized`, `Invalid JSON body`, `Validation failed`, `Internal Server Error`)                            | `input_value`: `z.string().min(1).max(500)` (`:8`) — accepts canonical keys or free text                                                                               |
| [`/api/session-history/[id]`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/session-history/%5Bid%5D.ts#L7-L167) | `DELETE`, `PATCH` | `context.locals.user` → `401 JSON`            | **EN JSON** (note `rls-security.spec.ts:190` asserts `body.error === "Not Found"` — keep API JSON English!)                | `PATCH` updates `note`, `completed_count`, `skipped_count`                                                                                                             |

#### Quick-Pick Flow & `BODY_AREA_KEYWORD_MAP` Gaps

- **Current flow:** [`src/pages/break-input.astro:26-85`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/break-input.astro#L26-L85) submits Polish display labels (`"Oczy i wzrok"`, `"Kark i szyja"`, `"Lędźwie i plecy"`, `"Pośladki i biodra"`, `"Dłonie i nadgarstki"`, `"Zaskocz mnie"`) as `name="quickPick"`. [`src/pages/api/break-input.ts:53-64`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/break-input.ts#L53-L64) runs `parseBreakInputTags(textToAnalyze)` and stores `value` verbatim into `pomostretch.break_input`, which [`useExerciseSequence.ts:103`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/hooks/useExerciseSequence.ts#L103) persists to `break_session.input_value` (fallback `"Przerwa"`).
- **Critical keyword gaps in [`src/lib/break-input-keywords.ts:6-64`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/lib/break-input-keywords.ts#L6-L64):**
  - `random` (`:62`) has `["zaskocz", "losow", "miks", "dowoln", "random"]` — **missing `"surprise"`** (plus `"mix"`, `"shuffle"`, `"anything"`).
  - `eyes` (`:7`) lacks `"vision"`, `"sight"`, `"screen"`, `"strain"`, `"blurry"`, `"monitor"`.
  - `neck` (`:8`) lacks `"cervical"`, `"nape"`, `"traps"`, `"headache"`.
  - `shoulders` (`:9`) lacks `"upper back"`, `"scapula"`, `"rotator"`, `"chest"` (and plain `.includes("back")` currently routes `"upper back"` to `lower_back`).
  - `lower_back` (`:10-22`) lacks `"spine"`, `"spinal"`, `"waist"`, `"posture"`, `"slouch"`.
  - `glutes_hips` (`:23-44`) lacks `"sciatic"`, `"sitting"`, `"chair"`, `"pelvis"`, `"hamstring"`, `"tailbone"`.
  - `wrists_hands` (`:45-61`) lacks `"carpal"`, `"tunnel"`, `"mouse"`, `"keyboard"`, `"typing"`, `"palm"`, `"thumb"`, `"elbow"`, `"tendon"`.
  - `general` (`:63`) lacks `"everything"`, `"full body"`, `"whole body"`, `"overall"`, `"stretch"`, `"tired"`, `"stiff"`.

---

### 3. Database Schema, 73-Exercise Catalog & Legacy History Data

#### `public.exercise` & `public.break_session` Schema & RLS

- **`public.exercise`** ([`20260715120000_create_exercise_table.sql`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/supabase/migrations/20260715120000_create_exercise_table.sql#L4-L21) + [`20260802110000`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/supabase/migrations/20260802110000_add_exercise_image_and_seed.sql#L2) + [`20260802143000`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/supabase/migrations/20260802143000_seed_more_exercises.sql#L5) + [`20260802091600`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/supabase/migrations/20260802091600_fix_exercise_grant_authenticated_only.sql#L3-L7)):
  - Columns: `id uuid PK`, `name text NOT NULL UNIQUE (exercise_name_key)`, `description text NOT NULL`, `duration_seconds int CHECK (30..120)`, `body_areas text[] CHECK (len > 0)`, `created_at timestamptz`, `image text NULL`.
  - RLS enabled; `SELECT` policy for `authenticated` only; `GRANT SELECT` to `authenticated` only (revoked from `anon`); `NOTIFY pgrst, 'reload schema';`.
  - Adding `name_en text` and `description_en text` via `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` and backfilling via `UPDATE public.exercise SET name_en = ..., description_en = ... WHERE name = ...` + `NOTIFY pgrst, 'reload schema';` is 100% idempotent, non-destructive, and compatible with `exercise_name_key`, `selected_exercise_ids`, and `supabase.from("exercise").select("*")` (`exercise-sequence.astro:25`).
- **`public.break_session`** ([`20260715120100_create_break_session_table.sql`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/supabase/migrations/20260715120100_create_break_session_table.sql#L4-L51)):
  - `input_kind CHECK (input_kind IN ('quick_pick', 'free_text'))`, `input_value text NOT NULL` (**no CHECK/enum constraint**), `derived_tags text[] CHECK (len > 0)`, `selected_exercise_ids uuid[] CHECK (1..3)`, `note text CHECK (len <= 500)`.
  - RLS enabled with 4 `auth.uid() = user_id` policies (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) for `authenticated`.

#### Complete Verified List of All 73 Surviving DB Exercises

_(Distribution: `general` 18, `lower_back` 16, `shoulders` 15, `neck` 13, `glutes_hips` 12, `eyes` 10, `wrists_hands` 10. Original 15 legacy rows from `20260715120000` were purged by `20260802112855_remove_legacy_exercises.sql:2`. `M11` = `20260802110000_add_exercise_image_and_seed.sql`, `M14` = `20260802143000_seed_more_exercises.sql`, `M22` = `20260910220000_expand_exercise_catalog_x2.sql`. Rows #3 and #12 had `'wrists_hands'` appended by `M22:3`.)_

| #   | Polish `name` (DB unique key)                         | Source   | Effective `body_areas`                   | Sec | `image`                                   | Existing `name_en` (`exercises-seed.json`) |
| --- | ----------------------------------------------------- | -------- | ---------------------------------------- | --- | ----------------------------------------- | ------------------------------------------ |
| 1   | `Skłony głowy`                                        | `M11:4`  | `['neck']`                               | 60  | `images/neck-nods.svg`                    | `Neck nods`                                |
| 2   | `Krążenia ramion`                                     | `M11:5`  | `['shoulders']`                          | 45  | `images/shoulder-rolls.svg`               | `Shoulder rolls`                           |
| 3   | `Rozciąganie nadgarstków`                             | `M11:6`  | `['general', 'wrists_hands']`            | 60  | `images/wrist-flexor-stretch.svg`         | `Wrist flexor stretch`                     |
| 4   | `Reguła 20-20-20`                                     | `M11:7`  | `['eyes']`                               | 30  | `images/20-20-20-eye-rule.svg`            | `20-20-20 eye rule`                        |
| 5   | `Cofanie brody`                                       | `M11:8`  | `['neck', 'general']`                    | 60  | `images/chin-tuck.svg`                    | `Chin tuck`                                |
| 6   | `Rozciąganie boku szyi`                               | `M11:9`  | `['neck', 'shoulders']`                  | 60  | `images/upper-trap-stretch.svg`           | `Upper trap stretch`                       |
| 7   | `Rozciąganie szyi w skos`                             | `M11:10` | `['neck', 'shoulders']`                  | 60  | `images/levator-scapulae-stretch.svg`     | `Levator scapulae stretch`                 |
| 8   | `Wyprost piersiowy w krześle`                         | `M11:11` | `['shoulders', 'general']`               | 60  | `images/thoracic-extension-on-chair.svg`  | `Thoracic extension on chair`              |
| 9   | `Łuk i koci grzbiet siedząc`                          | `M11:12` | `['shoulders', 'lower_back', 'general']` | 90  | `images/seated-back-arch-and-round.svg`   | `Seated arch and round`                    |
| 10  | `Skręt kręgosłupa siedząc`                            | `M11:13` | `['shoulders', 'lower_back']`            | 60  | `images/seated-spinal-twist.svg`          | `Seated spinal twist`                      |
| 11  | `Skłon boczny stojąc`                                 | `M11:14` | `['shoulders', 'lower_back']`            | 45  | `images/standing-side-bend.svg`           | `Standing side bend`                       |
| 12  | `Mobilizacja nerwu nadgarstka`                        | `M11:15` | `['general', 'wrists_hands']`            | 60  | `images/median-nerve-glide.svg`           | `Median nerve glide`                       |
| 13  | `Gimnastyka ścięgien palców`                          | `M11:16` | `['general']`                            | 45  | `images/finger-tendon-glide.svg`          | `Finger tendon glide`                      |
| 14  | `Zakrywanie oczu dłońmi`                              | `M11:17` | `['eyes']`                               | 45  | `images/eye-palming.svg`                  | `Eye palming`                              |
| 15  | `Przerzucanie wzroku blisko-daleko`                   | `M11:18` | `['eyes']`                               | 45  | `images/near-far-eye-shifts.svg`          | `Near-far eye shifts`                      |
| 16  | `Pozycja czwórki siedząc`                             | `M11:19` | `['general']`                            | 90  | `images/seated-figure-4.svg`              | `Seated figure-4 stretch`                  |
| 17  | `Przyciąganie kolan siedząc`                          | `M11:20` | `['general', 'lower_back']`              | 60  | `images/seated-knee-hugs.svg`             | `Seated knee hugs`                         |
| 18  | `Krążenia i zginanie stóp`                            | `M11:21` | `['general']`                            | 45  | `images/ankle-pumps-and-circles.svg`      | `Ankle pumps and circles`                  |
| 19  | `Oddech kwadratowy 4-4-4-4`                           | `M11:22` | `['general']`                            | 90  | `images/box-breathing.svg`                | `Box breathing`                            |
| 20  | `Oddech przeponowy`                                   | `M11:23` | `['general']`                            | 90  | `images/diaphragmatic-breathing.svg`      | `Diaphragmatic breathing`                  |
| 21  | `Ściąganie łopatek`                                   | `M11:24` | `['shoulders', 'general']`               | 45  | `images/shoulder-blade-squeeze.svg`       | `Shoulder blade squeeze`                   |
| 22  | `Anioły przy ścianie`                                 | `M11:25` | `['shoulders', 'general']`               | 60  | `images/wall-angels.svg`                  | `Wall angels`                              |
| 23  | `Otwarcie klatki w futrynie`                          | `M11:26` | `['shoulders']`                          | 60  | `images/doorway-pec-stretch.svg`          | `Doorway pec stretch`                      |
| 24  | `Stretch zginaczy bioder stojąc`                      | `M11:27` | `['general']`                            | 90  | `images/standing-hip-flexor-stretch.svg`  | `Standing hip flexor stretch`              |
| 25  | `Marsz w miejscu z wspięciami`                        | `M11:28` | `['general']`                            | 60  | `images/march-and-calf-raises.svg`        | `March in place with calf raises`          |
| 26  | `Masaż skroni`                                        | `M14:11` | `['eyes']`                               | 60  | `images/eye-palming.svg`                  | —                                          |
| 27  | `Szybkie mruganie`                                    | `M14:18` | `['eyes']`                               | 30  | `images/near-far-eye-shifts.svg`          | —                                          |
| 28  | `Wodzenie wzrokiem po ósemce`                         | `M14:25` | `['eyes']`                               | 60  | `images/20-20-20-eye-rule.svg`            | —                                          |
| 29  | `Ogniskowanie na kciuku`                              | `M14:32` | `['eyes']`                               | 45  | `images/near-far-eye-shifts.svg`          | —                                          |
| 30  | `Rozluźnianie powiek`                                 | `M14:39` | `['eyes']`                               | 45  | `images/eye-palming.svg`                  | —                                          |
| 31  | `Rozciąganie karku w dół`                             | `M14:48` | `['neck']`                               | 60  | `images/neck-nods.svg`                    | —                                          |
| 32  | `Rozciąganie boku szyi z rotacją`                     | `M14:55` | `['neck']`                               | 45  | `images/levator-scapulae-stretch.svg`     | —                                          |
| 33  | `Lekki masaż karku`                                   | `M14:62` | `['neck']`                               | 60  | `images/upper-trap-stretch.svg`           | —                                          |
| 34  | `Przeginanie miednicy siedząc`                        | `M14:71` | `['lower_back']`                         | 60  | `images/seated-back-arch-and-round.svg`   | —                                          |
| 35  | `Rozciąganie mięśnia gruszkowatego w krześle`         | `M14:78` | `['lower_back']`                         | 60  | `images/seated-figure-4.svg`              | —                                          |
| 36  | `Pozycja gołębia na krześle (Figure-4)`               | `M22:12` | `['glutes_hips', 'lower_back']`          | 60  | `images/seated-figure-4-deep.svg`         | —                                          |
| 37  | `Izometryczne spinanie pośladków`                     | `M22:13` | `['glutes_hips']`                        | 45  | `images/glute-squeezes.svg`               | —                                          |
| 38  | `Wypady przy biurku`                                  | `M22:14` | `['glutes_hips']`                        | 60  | `images/desk-lunge.svg`                   | —                                          |
| 39  | `Siedzący motyl`                                      | `M22:15` | `['glutes_hips']`                        | 60  | `images/seated-butterfly.svg`             | —                                          |
| 40  | `Przysiad asystowany biurkiem`                        | `M22:16` | `['glutes_hips']`                        | 45  | `images/desk-assisted-squat.svg`          | —                                          |
| 41  | `Odwodzenie biodra stojąc`                            | `M22:17` | `['glutes_hips']`                        | 60  | `images/standing-hip-abduction.svg`       | —                                          |
| 42  | `Rozciąganie pasma biodrowo-piszczelowego`            | `M22:18` | `['glutes_hips']`                        | 45  | `images/standing-it-band-stretch.svg`     | —                                          |
| 43  | `Krążenia biodrami na piłce lub krześle`              | `M22:19` | `['glutes_hips', 'lower_back']`          | 60  | `images/pelvic-circles.svg`               | —                                          |
| 44  | `Marsz w miejscu z wysokim kolanem`                   | `M22:20` | `['glutes_hips']`                        | 60  | `images/high-knee-march.svg`              | —                                          |
| 45  | `Stojące kopnięcia w tył`                             | `M22:21` | `['glutes_hips']`                        | 45  | `images/standing-kickbacks.svg`           | —                                          |
| 46  | `Siedzące unoszenie kolana`                           | `M22:22` | `['glutes_hips']`                        | 45  | `images/seated-knee-raise.svg`            | —                                          |
| 47  | `Aktywacja mięśnia gruszkowatego`                     | `M22:23` | `['glutes_hips', 'lower_back']`          | 60  | `images/piriformis-activation.svg`        | —                                          |
| 48  | `Rozciąganie nadgarstków modlitewne (Prayer Stretch)` | `M22:24` | `['wrists_hands']`                       | 45  | `images/prayer-stretch.svg`               | —                                          |
| 49  | `Odwrotne modlitewne rozciąganie`                     | `M22:25` | `['wrists_hands']`                       | 45  | `images/reverse-prayer-stretch.svg`       | —                                          |
| 50  | `Poślizg nerwu łokciowego (Ulnar Glide)`              | `M22:26` | `['wrists_hands']`                       | 45  | `images/ulnar-nerve-glide.svg`            | —                                          |
| 51  | `Otrzepywanie dłoni z wody`                           | `M22:27` | `['wrists_hands']`                       | 30  | `images/hand-wrist-shake.svg`             | —                                          |
| 52  | `Rozkładanie wachlarza palców`                        | `M22:28` | `['wrists_hands']`                       | 45  | `images/finger-fan.svg`                   | —                                          |
| 53  | `Krążenia w ósemki nadgarstkami`                      | `M22:29` | `['wrists_hands']`                       | 60  | `images/wrist-figure-8.svg`               | —                                          |
| 54  | `Masaż kłębu kciuka (Thenar Massage)`                 | `M22:30` | `['wrists_hands']`                       | 60  | `images/thenar-massage.svg`               | —                                          |
| 55  | `Biurowe pompki na palcach`                           | `M22:31` | `['wrists_hands']`                       | 45  | `images/desk-finger-pushups.svg`          | —                                          |
| 56  | `Przeprosty McKenziego na stojąco`                    | `M22:32` | `['lower_back']`                         | 45  | `images/standing-mckenzie-extension.svg`  | —                                          |
| 57  | `Dekompresja na krześle`                              | `M22:33` | `['lower_back']`                         | 30  | `images/chair-pushup-decompression.svg`   | —                                          |
| 58  | `Zegar miednicy na siedząco`                          | `M22:34` | `['lower_back']`                         | 60  | `images/pelvic-clock-tilts.svg`           | —                                          |
| 59  | `Podparty opad w przód`                               | `M22:35` | `['lower_back', 'shoulders']`            | 60  | `images/supported-forward-fold.svg`       | —                                          |
| 60  | `Siedzące sięganie w bok (Lat Reach)`                 | `M22:36` | `['lower_back', 'general']`              | 60  | `images/seated-lat-reach.svg`             | —                                          |
| 61  | `Skręt kręgosłupa z założoną nogą`                    | `M22:37` | `['lower_back']`                         | 60  | `images/cross-leg-spinal-twist.svg`       | —                                          |
| 62  | `Zwolnienie podpotyliczne`                            | `M22:38` | `['neck']`                               | 45  | `images/suboccipital-release.svg`         | —                                          |
| 63  | `Sięganie uchem do barku (Ear-to-Shoulder)`           | `M22:39` | `['neck']`                               | 60  | `images/ear-shoulder-reach.svg`           | —                                          |
| 64  | `Izometryczna stabilizacja szyi`                      | `M22:40` | `['neck']`                               | 60  | `images/isometric-neck-stabilization.svg` | —                                          |
| 65  | `Retrakcja szyjna z palcem`                           | `M22:41` | `['neck']`                               | 45  | `images/cervical-retraction.svg`          | —                                          |
| 66  | `Spojrzenie przez ramię`                              | `M22:42` | `['neck']`                               | 45  | `images/over-shoulder-look.svg`           | —                                          |
| 67  | `Rozszerzenie klatki ze splotem`                      | `M22:43` | `['shoulders', 'general']`               | 60  | `images/chest-expansion-clasp.svg`        | —                                          |
| 68  | `Z pozycji W do Y`                                    | `M22:44` | `['shoulders']`                          | 60  | `images/seated-w-to-y.svg`                | —                                          |
| 69  | `Opadnięcie w dół w biurku (Puppy Sink)`              | `M22:45` | `['shoulders', 'lower_back']`            | 45  | `images/desk-puppy-sink.svg`              | —                                          |
| 70  | `Rozciąganie naramiennego (Cross-body)`               | `M22:46` | `['shoulders']`                          | 60  | `images/cross-body-deltoid.svg`           | —                                          |
| 71  | `Uścisk brwi i ulga (Brow Pinch)`                     | `M22:47` | `['eyes', 'neck']`                       | 45  | `images/brow-pinch-release.svg`           | —                                          |
| 72  | `Zegar kształtów oczami`                              | `M22:48` | `['eyes']`                               | 60  | `images/eye-shapes-clock.svg`             | —                                          |
| 73  | `Oddech przywspółczulny (4-7-8)`                      | `M22:49` | `['general']`                            | 90  | `images/parasympathetic-breath-478.svg`   | —                                          |

#### `FALLBACK_EXERCISE_CATALOG` (`src/lib/exercise-catalog.ts:3-67`, 7 rows)

`neck-1` (`Skłony głowy`), `neck-2` (`Cofanie brody`), `eyes-1` (`Reguła 20-20-20`), `shoulders-1` (`Krążenia ramion`), `general-1` (`Rozciąganie nadgarstków`), `glutes-1` (`Pozycja gołębia na krześle`), `back-1` (`Dekompresja na krześle`). All 7 need `name_en` + `description_en`.

#### Legacy & Current `break_session.input_value` Values (`input_kind = 'quick_pick'`)

All known values stored in existing/future `break_session` rows that History must map to the active locale:

- Current 6 Polish quick-picks: `"Oczy i wzrok"` (`eyes`), `"Kark i szyja"` (`neck`), `"Lędźwie i plecy"` (`lower_back`), `"Pośladki i biodra"` (`glutes_hips`), `"Dłonie i nadgarstki"` (`wrists_hands`), `"Zaskocz mnie"` (`random`).
- Earlier M3 quick-picks: `"Tylko oczy"` (`eyes`), `"Tylko kark"` (`neck`), `"Ogólne"` (`general`).
- Empty fallback: `"Przerwa"` (`general` / generic `"Break"`).
- Canonical keys (new writes & E2E inserts like `rls-security.spec.ts:138`): `eyes`, `neck`, `shoulders`, `lower_back`, `glutes_hips`, `wrists_hands`, `random`, `general`.
- `input_kind = 'free_text'` rows and `note` fields stay verbatim as typed.

---

### 4. Tests, CI Pipeline & Risk Register

- **Test stack & CI:** [`vitest.config.ts`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/vitest.config.ts) (`npm run test`, 4 files / 27 unit tests), [`playwright.config.ts`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/playwright.config.ts) (`npm run test:e2e`, 4 files / 8 tests, single Chromium project, **no `locale` set**), [`.github/workflows/ci.yml`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/.github/workflows/ci.yml) (`ubuntu-latest`, Node 22: `astro sync` → `lint` → `test` → `test:e2e` → `build`).
- **Unit tests impact:**
  - `src/lib/auth-errors.test.ts:5-18`: pins 1-arg `translateAuthError(rawError)` returning Polish. Adding optional `locale: Locale = "pl"` preserves backward compatibility while enabling EN unit tests.
  - `src/lib/break-input-parser.test.ts:4-46`: needs EN test cases for all body areas + `"surprise me"`.
  - `src/lib/rule-engine.test.ts:5-21,95-97`: constructs `Exercise` mock literals — keep `name_en?: string` / `description_en?: string` optional on `Exercise` (with fallback to `name`/`description`) or update mocks.
  - `src/lib/time-utils.test.ts`: locale-neutral.
- **E2E tests impact under `Accept-Language: en-US` (CI default):**
  - `tests/e2e/landing-page.spec.ts:13,17` (`R-14`): asserts `/Skup się na kodzie/i` and `/Zacznij za darmo/i` + exact `href="/auth/signup"`. **Breaks on `en-US`.**
  - `tests/e2e/break-input.spec.ts:47-64` (`R-04`): asserts Polish dashboard/break/exercise labels (`"Gotowy na sesję?"`, `"Zaskocz mnie"`, `"Zrobione"`). **Breaks on `en-US`.**
  - `tests/e2e/us-01.spec.ts:54-91` (`R-03`): asserts Polish dashboard/break/exercise labels and `/^Ćwiczenie 1 z \d+$/`. **Breaks on `en-US`.**
  - `tests/e2e/rls-security.spec.ts:30-52,190` (`R-05`): auth locators already accept `Create account|Zarejestruj` and `Sign in|Zaloguj` (keep EN signup button copy `"Create account"` or update regex); `:190` asserts `body.error === "Not Found"` (keep API JSON errors English).
- **Risk Register (`context/foundation/test-plan.md:54-70`):** Existing IDs are `R-01` through `R-14`. **Next free Risk IDs per Lesson L6: `R-15`+** (e.g., `R-15` for auto-detected English landing + full US-01 cycle with zero Polish leaks, `R-16` for PL/EN switcher persistence & `?lang=en` link override across auth redirects).
- **Lint & CI rules (`eslint.config.js`, `.prettierrc.json`, L20/L21/L24):** `strictTypeChecked` + `react-compiler` + `eslintPluginPrettier` (`endOfLine: "auto"`). Always run `npm run lint` locally before pushing; any new `useEffect` `isMounted` guard needs `/* eslint-disable react-hooks/set-state-in-effect */`.

---

## Code References

- [`astro.config.mjs:10-27`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/astro.config.mjs#L10-L27) — Astro 6 SSR + Cloudflare adapter, no i18n config
- [`src/env.d.ts:1-6`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/env.d.ts#L1-L6) — `App.Locals` (`user`, `supabase`)
- [`src/types.ts:1-21`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/types.ts#L1-L21) — `TimerState`, `Exercise`, `BreakInputCookie`
- [`src/middleware.ts:4-26`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/middleware.ts#L4-L26) — `PROTECTED_ROUTES`, auth resolution, `/auth/signin` redirect
- [`src/layouts/Layout.astro:6-36`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/layouts/Layout.astro#L6-L36) — `<html lang="en">`, config-error banner
- [`src/components/Topbar.astro:1-40`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/Topbar.astro#L1-L40) — Top navigation + `<InfoButton client:only="react" />`
- [`src/pages/break-input.astro:24-109`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/break-input.astro#L24-L109) — 6 quick-pick buttons submitting localized labels
- [`src/pages/api/break-input.ts:8-75`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/pages/api/break-input.ts#L8-L75) — Zod Polish error, keyword parsing, `pomostretch.break_input` cookie
- [`src/lib/break-input-keywords.ts:6-64`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/lib/break-input-keywords.ts#L6-L64) — PL/EN keyword map (missing `"surprise"` in `random`)
- [`src/lib/auth-errors.ts:1-12`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/lib/auth-errors.ts#L1-L12) — Polish-only auth error mapper
- [`src/lib/config-status.ts:1-21`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/lib/config-status.ts#L1-L21) — Static Polish config status constants
- [`src/lib/exercise-catalog.ts:3-67`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/lib/exercise-catalog.ts#L3-L67) — 7 Polish fallback exercises
- [`src/components/HistoryList.tsx:51-190`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/HistoryList.tsx#L51-L190) — Hardcoded `"pl-PL"` date formatting, raw `input_value`/`input_kind`, Polish `alert`/`confirm`
- [`src/components/hooks/useExerciseSequence.ts:31-117`](https://github.com/Michal3run/mvp-pomostretch/blob/a505fb165487fdab81768b6006edb67394642238/src/components/hooks/useExerciseSequence.ts#L31-L117) — Sequence persistence & `"Przerwa"` fallback (`:103`)

## Architecture Insights

1. **Zero-flash SSR locale contract (L11 & L18):** Because Astro mounts 6 independent React islands (`InfoButton` is `client:only="react"`, 5 are `client:load`) with no shared React tree, locale MUST be resolved once on the server in `src/middleware.ts` → `context.locals.locale`, rendered into `<html lang={locale}>`, and passed explicitly as a `locale` prop to every React island (including `InfoButton` inside `Topbar.astro`). Translation dictionaries and `t()` helpers must live in pure `.ts` modules (`src/lib/i18n/`), with `export type Locale = "pl" | "en"` in `src/types.ts`.
2. **Preserve flat routes (avoid `/en/` URL prefixes):** All 13+ redirects, `PROTECTED_ROUTES`, and all 4 E2E specs assume flat root-relative URLs (`/`, `/dashboard`, `/auth/signin`, etc.). Resolving locale via precedence **`?lang=pl|en` query param (also sets cookie) → `pomostretch.lang` cookie → `Accept-Language` header → fallback `"en"` or `"pl"`** satisfies browser auto-detection, topbar switching (via a tiny `POST /api/locale` or cookie + reload/navigation), and shareable English links (`https://pomo-stretch.michal3run.workers.dev/?lang=en`) with zero route duplication.
3. **Canonical domain persistence + backward-compatible History:** Changing quick-pick button `value` attributes in `break-input.astro` to canonical keys (`eyes`, `neck`, `lower_back`, `glutes_hips`, `wrists_hands`, `random`) decouples domain storage from UI language, eliminates the `"Surprise me"` parsing failure, and keeps `break_session.input_value` language-neutral going forward — while a small legacy-label normalization map in the History view transparently localizes pre-existing Polish `quick_pick` rows (`"Kark i szyja"`, `"Tylko kark"`, `"Przerwa"`, etc.).
4. **Live-safe exercise catalog schema:** Adding nullable `name_en text` and `description_en text` columns on `public.exercise` (backfilled for all 73 rows by `WHERE name = ...` + `NOTIFY pgrst, 'reload schema'`) preserves `UNIQUE (name)` and existing `selected_exercise_ids` UUIDs, requires zero RLS changes, and lets `ExerciseSequence` render `locale === "en" ? (ex.name_en ?? ex.name) : ex.name` safely even before/during migration rollout.
5. **History `toLocaleString` hydration hazard:** `HistoryList.tsx:97` formats dates with `toLocaleString` during both Cloudflare SSR (UTC) and browser hydration (local timezone). Worth either guarding with `isMounted` (with the L21 ESLint directive) or formatting deterministically in UTC/ISO on SSR before hydrating local time.

## Historical Context (from prior changes)

- `context/archive/2026-08-02-m7-uat-polish/plan.md` & `research.md` — Seeded initial 25 exercises (`name_pl`/`description_pl` → `name`/`description`); established FK safety (do not delete exercises referenced by `break_session`).
- `context/archive/2026-09-07-landing-page-redesign/reviews/impl-review.md` — Flagged mixed EN/PL UI between `Topbar.astro` and `Welcome.astro` and `<html lang="en">` mismatch.
- `context/archive/2026-09-10-exercise-catalog-expansion/plan.md` & `reviews/impl-review.md` — Expanded catalog to 73 exercises and 6 quick-picks; established non-destructive `UPDATE` and `WHERE NOT EXISTS` migration idempotency + 401 JSON API auth rule (L15).
- `context/archive/2026-09-12-ui-polish-redesign/plan.md` — Unified UI to Polish-only and created `auth-errors.ts`, explicitly deferring full i18n to post-MVP.
- `context/archive/2026-09-12-e2e-compliance-fixes/reviews/impl-review.md` & `context/archive/2026-09-12-landing-page-e2e-test/reviews/impl-review.md` — Documented past E2E failures from PL/EN label drift, `FormData` hydration races (L22), and structural vs data-specific assertions (L23).

## Related Research

- `context/changes/i18n-pl-en/frame.md` — Problem framing and locked scope decisions for this change
- `context/archive/2026-08-01-m6-testing/research.md` — E2E hydration patterns for `PomodoroTimer`
- `context/archive/2026-08-02-m7-uat-polish/research.md` — Initial exercise catalog seed mapping

## Open Questions

1. **Fallback locale when `Accept-Language` has neither `pl` nor `en` (e.g., `de-DE`, `fr-FR`, or missing header):** Default to `"en"` (most accessible for international colleagues) or `"pl"`? _(To confirm in `/10x-plan`.)_
2. **Playwright E2E strategy for PL vs EN:** Should existing E2E specs (`landing-page`, `break-input`, `us-01`) pin `locale: "pl-PL"` while adding dedicated English E2E coverage (`R-15` / `R-16`), or run a dual-locale Playwright matrix? _(To decide in `/10x-plan`.)_
3. **Two breathing SVGs with short English `<text>` (`box-breathing.svg`, `parasympathetic-breath-478.svg`):** Acceptable as-is (tiny universal `"in 4s"`/`"hold 4s"` cues) or replace with numeric-only/icon labels? _(Minor — likely out of scope for `i18n-pl-en`.)_
