<!-- PLAN-REVIEW-REPORT -->

# Plan Review: Bilingual Polish & English Support (i18n-pl-en)

- **Plan**: `context/changes/i18n-pl-en/plan.md`
- **Mode**: Deep (2-pass audit: Pass 1 Opus F1–F6 + Pass 2 Clean-Code, Strict-Lint & Coverage Audit F7–F11)
- **Date**: 2026-12-23
- **Verdict**: SOUND (all 11 findings resolved in `plan.md` and `plan-brief.md`)
- **Findings**: 2 critical (fixed), 7 warnings (fixed), 2 observations (fixed)

## Verdicts

| Dimension             | Initial Verdict | Post-Fix Verdict |
| --------------------- | --------------- | ---------------- |
| End-State Alignment   | FAIL            | PASS             |
| Lean Execution        | PASS            | PASS             |
| Architectural Fitness | WARNING         | PASS             |
| Blind Spots           | WARNING         | PASS             |
| Plan Completeness     | WARNING         | PASS             |

## Grounding

`Grounding: 41/41 paths ✓, 12/12 symbols ✓ (PROTECTED_ROUTES, untyped createServerClient, strictTypeChecked + react-compiler:error, plain vitest/config without astro:env/server, auth flex wrappers, rls-security anchored label regexes, 73 DB exercises, Progress↔Phase 1:1 ✓), brief↔plan ✓`

## Findings

### F1 — Topbar switcher not rendered on `/auth/*` or `/break-input` (Opus Pass 1)

- **Severity**: ❌ CRITICAL
- **Impact**: 🔎 MEDIUM — real tradeoff; pause to reason through it
- **Dimension**: End-State Alignment
- **Location**: Phase 4 §1–§3, Phase 6 `R-16`, Overview
- **Detail**: `<Topbar />` is only mounted on `dashboard.astro`, `history.astro`, and `Welcome.astro`. Without a standalone switcher component, `/auth/signin`, `/auth/signup`, `/auth/success`, and `/break-input` had no switcher, breaking `R-16` and trapping unauthenticated visitors redirected to `/auth/signin`.
- **Decision**: FIXED via Fix A (`src/components/LanguageSwitcher.astro` rendered inside `Topbar.astro` and above the card on `/auth/*` and `/break-input`; omitted on `/exercise-sequence` so active countdowns never restart; Overview/Approach aligned in Pass 2).

### F7 — Unpinned English auth field labels break `rls-security.spec.ts` & missing `flex-col` on auth pages (Pass 2)

- **Severity**: ❌ CRITICAL
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots / End-State Alignment
- **Location**: Phase 1 §2 (`translations.ts`), Phase 4 §3 (`auth/*.astro`)
- **Detail**: (1) `tests/e2e/rls-security.spec.ts:31-32` stays unpinned (`en-US`) and matches password fields with anchored `/^hasło$|^password$/i` and `/potwierdź hasło|^confirm password$/i`. The plan pinned `"Create account"` / `"Sign in"` button labels, but left field labels unpinned — any phrasing like `"Your password"` or `"Repeat password"` breaks CI E2E in Phase 5. (2) `src/pages/auth/{signin,signup,success}.astro:9` use `flex min-h-screen items-center justify-center` without `flex-col`; placing `<LanguageSwitcher />` above the card without `flex-col` renders it horizontally beside the card.
- **Fix**: Pin English auth field labels (`"Email"`, `"Password"`, `"Confirm password"`) in Phase 1 §2 and add `flex-col` + width-matched right-aligned wrapper (`mb-3 flex w-full max-w-sm justify-end`) in Phase 4 §3.
- **Decision**: FIXED

### F2 — Polish E2E specs go red in CI during Phases 4–5 if pinning is deferred to Phase 6 (Opus Pass 1)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots
- **Location**: Phases 1, 2, 4, 5
- **Detail**: CI runs `npm run test:e2e` on `en-US` Chromium on every push. Deferring `test.use({ locale: "pl-PL" })` to Phase 6 and `?error=empty_input` UI mapping to Phase 4 would break intermediate phase commits.
- **Decision**: FIXED (moved `pl-PL` pinning to Phase 1 §5, added `test:e2e` checks `1.6`, `4.7`, `5.6`, and mapped `?error=empty_input` in `break-input.astro` in Phase 2 §3).

### F3 — Shared Supabase migration ordering and inaccurate PostgREST rollback claim (Opus Pass 1)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots
- **Location**: Phase 3, Migration Notes
- **Detail**: Dev, prod, and CI E2E share one Supabase project (`AGENTS.md:35`), and a missing `exercise_translation` table fails the embedded PostgREST select as a whole (`PGRST200` → `catalog = []` → 7-item fallback), rather than falling back to base `exercise` columns.
- **Decision**: FIXED (documented `npx supabase db push` before pushing Phase 3 code and accurate failure/rollback behavior).

### F4 — Generic English modifier keywords cause OR-based body-area dilution (Opus Pass 1)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots
- **Location**: Phase 2 §2 (`break-input-keywords.ts`)
- **Detail**: Generic modifiers (`"strain"`, `"stiff"`, `"tired"`, `"stretch"`, `"overall"`) collide across body areas under OR-based `matchesTags` (e.g., `"neck strain"` → `[eyes, neck]`).
- **Decision**: FIXED (removed generic modifiers, kept phrase `"eye strain"` / `"eyestrain"`, added collision unit tests).

### F5 — Unapplied contract gaps cut off by quota limit (`refererPath`, `strictTypeChecked` row cast, pinned EN quick-picks, `_locale` prop) (Opus Pass 1 → Applied in Pass 2)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Plan Completeness
- **Location**: Phases 1 §2–§3, 3 §3, 4 §4, 6 §3
- **Detail**: Opus hit quota before applying F5: (a) `refererPath` in `POST /api/locale` was undefined and raw `Referer` is an absolute URL rejected by `sanitizeLocaleRedirect`; (b) untyped `createServerClient` under `strictTypeChecked` requires an explicit `ExerciseWithTranslationRow` cast and stripping `exercise_translation` when mapping to `Exercise[]`; (c) English quick-pick labels were unpinned while `R-15` guessed `"Neck & shoulders" (or "Neck")` (and `"Neck & shoulders"` is inaccurate because `value="neck"` only queries `['neck']`); (d) Phase 4 §4 ambiguously said `prefixed _locale` on `Props`.
- **Fix**: Added `extractSameOriginPath(referer, requestUrl)`, `ExerciseWithTranslationRow` destructuring cast, exact pinned EN `quickPicks` (`"Eyes & vision"`, `"Neck"`, `"Lower back"`, `"Glutes & hips"`, `"Hands & wrists"`, `"Surprise me"`, `"General"`), and clarified `locale?: Locale` prop signature without `_locale` prop rename.
- **Decision**: FIXED

### F8 — Cross-language Polish/English stem collisions (`"rwa"`, `"rece"`, `"sitting"`, `"chair"`) & widened `BodyAreaTag` type (Pass 2)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots / Architectural Fitness
- **Location**: Phase 1 §1 (`src/types.ts`), Phase 2 §2 (`break-input-keywords.ts`, `break-input-parser.ts`)
- **Detail**: (1) Existing Polish 3–4 char stems collide with common English words via `.includes()`: `"rwa"` (`glutes_hips`) matches `"forward"` / `"afterward"` (`"leaning forward hurts my neck"` → `[neck, glutes_hips]`), and `"rece"` (`wrists_hands`) matches `"recently"` (`"my neck hurts recently"` → `[neck, wrists_hands]`). Proposed new `glutes_hips` words `"sitting"` and `"chair"` similarly pollute `"neck hurts from sitting in my chair"`. (2) `BODY_AREA_KEYWORD_MAP: Record<string, readonly string[]>` widens `export type BodyAreaTag = keyof typeof BODY_AREA_KEYWORD_MAP` to `string`, defeating compile-time tag exhaustiveness (L17).
- **Fix**: Define canonical `BodyAreaTag` in `src/types.ts`, use `satisfies Record<BodyAreaTag, readonly string[]>`, tighten `"rwa"` → `"rwa "` (`"rwa kulszowa"` still matches `"rwa "` and `"kulszow"`), match `"rece"` via `/\brece\b/`, handle `/upper[\s-]+back/`, drop `"sitting"` / `"chair"`, and add regression unit tests.
- **Decision**: FIXED

### F9 — Clean-code refactoring, `react-compiler` safety, and plain-Vitest `astro:env/server` isolation (Pass 2)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Architectural Fitness
- **Location**: Phase 2 §1–§2, Phase 4 §2, Phase 5 §1 & §3, Phase 6 §3
- **Detail**: (1) `eslint.config.js` sets `"react-compiler/react-compiler": "error"`; in `PomodoroTimer.tsx`, localizing `"(00:00) Przerwa!"` inside `calculateTime` (`useCallback`) requires adding the localized string to `useCallback` deps, and `PomodoroTimer.tsx` duplicates `MM:SS` formatting twice instead of reusing `formatDuration` from `@/lib/time-utils`. (2) `vitest.config.ts` uses plain `vitest/config` (no Astro Vite plugin), so `config-status.ts` needs a pure `isSupabaseConfigured` parameter to be unit-testable without `astro:env/server` resolution errors. (3) Extracting pure `formatSessionInputValue` / `formatBodyAreaTag` helpers keeps `HistoryList.tsx` slim, and extracting `tests/e2e/helpers/auth.ts` (`signUpAndSignIn`) avoids copy-pasting the 35-line L22 auth block a 4th time.
- **Fix**: Incorporated all four clean-code refactors into Phases 2, 5, and 6.
- **Decision**: FIXED

### F10 — Missing automated test coverage for fallback catalog, SQL 73-row join typos, runnable RLS checks, and legacy History E2E (Pass 2)

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots / Plan Completeness
- **Location**: Phase 3 §1–§2 & Criteria `3.2`–`3.3`, Phase 6 §3 (`i18n.spec.ts`), Testing Strategy
- **Detail**: (1) `getFallbackExerciseCatalog("en")` had zero unit tests. (2) Joining 73 English rows via `JOIN public.exercise e ON e.name = v.pl_name` silently drops rows on a 1-char Polish typo unless guarded by an atomic `DO $$ ... RAISE EXCEPTION ... $$` post-seed check in SQL + an offline Vitest check. (3) `.env` only has `SUPABASE_URL` and anon `SUPABASE_KEY` (no `DATABASE_URL` for `psql`), so Phase 3 `3.2`/`3.3` needed concrete REST/Supabase-client verification paths. (4) `tests/e2e/i18n.spec.ts` (`R-16`) did not verify legacy Polish `break_session` quick-pick adaptation (`"Kark i szyja"` → `"Neck"`) or `free_text` verbatim preservation in `/history`.
- **Fix**: Added atomic SQL `RAISE EXCEPTION` post-seed count check, `src/lib/exercise-catalog.test.ts` (fallback parity + FR-022 + offline 73-row SQL seed check), concrete REST/client RLS verification, and legacy + free-text History assertions in `R-16`.
- **Decision**: FIXED

### F6 — Existing Polish users on `en-US` browsers default to English until clicking `PL` (Opus Pass 1 → Applied in Pass 2)

- **Severity**: 💬 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Blind Spots
- **Location**: `plan-brief.md` Key Decisions, `plan.md` Migration Notes
- **Detail**: Polish developers who run `en-US` browsers without an existing `pomostretch.lang` cookie will initially land in English and click `PL` once (persisting for 1 year).
- **Decision**: FIXED (documented explicitly in Key Decisions and Migration Notes).

### F11 — Astro SSR `checkOrigin` CSRF header note for manual/API `POST /api/locale` testing (Pass 2)

- **Severity**: 💬 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Plan Completeness
- **Location**: Phase 1 §3 (`src/pages/api/locale.ts`)
- **Detail**: Astro 6 `output: "server"` enforces `checkOrigin` on form `POST` requests, returning `403` if `Origin` is omitted in raw `curl` or `APIRequestContext` calls (browser forms send `Origin` automatically).
- **Decision**: FIXED (noted in Phase 1 §3 contract).
