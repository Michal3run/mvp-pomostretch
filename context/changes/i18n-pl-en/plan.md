# Bilingual Polish & English Support (i18n-pl-en) Implementation Plan

## Overview

Implement full-stack bilingual Polish (`pl`) and English (`en`) support across PomoStretch so English-speaking colleagues can use the live application cleanly while Polish users keep full Polish support. This change lifts MVP Non-Goal #15 (`context/foundation/prd.md:214`) and covers server-resolved locale detection, a reusable zero-JS language switcher (`LanguageSwitcher.astro` inside `Topbar.astro` plus standalone on `/auth/*` and `/break-input`), a normalized `public.exercise_translation` table covering all 73 exercises, canonical quick-pick persistence with backward-compatible History rendering, bilingual auth/validation errors, expanded English keyword parsing, and dual-locale Playwright/Vitest coverage.

## Current State Analysis

Based on `context/changes/i18n-pl-en/frame.md` (Confidence: HIGH) and `context/changes/i18n-pl-en/research.md` (commit `a505fb1`):

- **UI & SSR Boundary (23 files):** Inline Polish copy is scattered across 11 `.astro` files, 9 `.tsx` files, and 3 `.ts` modules with zero i18n infrastructure. `Layout.astro:14` hardcodes `<html lang="en">` on Polish UI; 6 independent React islands (`InfoButton` via `client:only="react"`, 5 via `client:load`) share no React context; `HistoryList.tsx:97` hardcodes `toLocaleString("pl-PL")` during SSR without an `isMounted` guard; `SignUpForm.tsx:85` hardcodes `jeszcze N znaków` without Polish plural rules; 3 a11y strings (`PasswordToggle.tsx:14`, `dialog.tsx:63,98`) are hardcoded English.
- **Routing, Middleware & APIs:** `astro.config.mjs` runs `output: "server"` on Cloudflare Workers with no `i18n` config. `src/middleware.ts` checks flat unprefixed `PROTECTED_ROUTES` and redirects unauthenticated requests to `/auth/signin`. Thirteen+ server/client redirects and navigations assume flat root-relative paths. `POST /api/break-input` returns a Polish Zod string via `?error=`.
- **Database, 73 Exercises & Quick-Picks:** `public.exercise` has **73 surviving Polish-only rows** (`25 + 10 + 38` across 3 migrations, `UNIQUE (name)` on Polish `name`), **0/73** English descriptions, and 7 Polish rows in `FALLBACK_EXERCISE_CATALOG`. Quick-picks submit localized Polish strings verbatim into `break_session.input_value` (which has no DB CHECK/enum constraint), `useExerciseSequence.ts:103` falls back to `"Przerwa"`, and `BODY_AREA_KEYWORD_MAP.random` lacks `"surprise"`.
- **Tests & CI:** `playwright.config.ts` and `.github/workflows/ci.yml` configure no browser locale, so CI Chromium sends `Accept-Language: en-US,en;q=0.9`. Three of four E2E specs (`landing-page.spec.ts`, `break-input.spec.ts`, `us-01.spec.ts`) assert strictly Polish UI text. Next free Risk ID in `context/foundation/test-plan.md` is **`R-15`**.

## Desired End State

- An English-speaking colleague opening `https://pomo-stretch.michal3run.workers.dev` (with an `en-*` or non-Polish browser locale, or via `/?lang=en`) lands immediately on an English UI with `<html lang="en">`, signs up, runs a Pomodoro cycle, selects any quick-pick or English free-text pain description, receives English exercise titles and ergonomic instructions from all 73 Supabase exercises, and sees English History entries with zero Polish leaks.
- A Polish user (with a `pl*` browser locale or after toggling `PL` in the topbar) experiences the complete Polish UI, `<html lang="pl">`, and all 73 Polish exercises, with standard quick-picks in History (both new canonical rows and legacy Polish rows) adapting cleanly to whichever language is active while free-text inputs and notes stay verbatim.
- Switching languages in the topbar persists across reloads, auth redirects, and protected routes with zero SSR hydration flashes.
- `npm run lint`, `npm run test`, `npm run test:e2e`, and `npm run build` all pass locally and in CI, verifying both Polish regression specs and dedicated English + switcher specs (`R-15`, `R-16`).

### Key Discoveries

- `src/middleware.ts:19-23` redirects unauthenticated requests to `/auth/signin` without preserving query parameters — `?lang=` parsing and cookie persistence must run **before** the `PROTECTED_ROUTES` redirect.
- `supabase/migrations/20260715120100_create_break_session_table.sql:10` defines `input_value text NOT NULL` with no CHECK constraint, so storing canonical quick-pick keys (`eyes`, `neck`, `lower_back`, `glutes_hips`, `wrists_hands`, `random`) requires zero `break_session` migration.
- `supabase/migrations/20260802143000_seed_more_exercises.sql:5` enforces `UNIQUE (name)` on `public.exercise(name)`, enabling deterministic, idempotent backfill of `public.exercise_translation` by joining on Polish `name`.
- `src/lib/break-input-parser.ts:13` uses plain `.includes()`, so `"upper back"` currently triggers `lower_back` via `"back"`, and `BODY_AREA_KEYWORD_MAP.random` (`src/lib/break-input-keywords.ts:62`) lacks `"surprise"`.
- `tests/e2e/rls-security.spec.ts:33` matches `/Create account|Zarejestruj/i` and `:190` asserts `body.error === "Not Found"` — English signup CTA copy should be `"Create account"` and JSON API error payloads must remain English.

## What We're NOT Doing

- **URL-prefix locale routing (`/en/...`, `/pl/...`):** Flat routes with middleware resolution preserve all 13+ redirects, `PROTECTED_ROUTES`, and existing URL contracts.
- **Third-party i18n frameworks (`i18next`, `paraglide`, etc.):** Zero-dependency typed TypeScript dictionaries in `src/lib/i18n/` keep Cloudflare Worker bundle size tiny and strictly type-checked.
- **3+ languages in UI copy right now:** `public.exercise_translation` is schema-ready for future locales (`CHECK (locale ~ '^[a-z]{2}$')`), but UI dictionaries and seed translations ship `pl` and `en` only.
- **Redrawing the 2 breathing SVGs (`box-breathing.svg`, `parasympathetic-breath-478.svg`):** Short `"in 4s"`/`"hold 4s"` cues inside SVGs remain untouched.
- **Translating user-authored content:** `break_session.note` and `input_kind = 'free_text'` values always render verbatim.
- **Translating JSON API error payloads (`/api/session-history/**`, 401 `Unauthorized`):** Machine-level JSON API errors stay English (pinned by `rls-security.spec.ts:190`).
- **New product features (custom timer durations, audio notifications, OAuth, or `npm audit` dependency upgrades):** Tracked separately from `i18n-pl-en`.

## Implementation Approach

1. **Server-Resolved Locale Contract (L11, L18):** Resolve `locale: Locale` once per request in `src/middleware.ts` with precedence **`?lang=pl|en` query param → `pomostretch.lang` cookie → `Accept-Language` header (`pl*` → `"pl"`, else `"en"`) → fallback `"en"`**, attach it to `context.locals.locale`, render `<html lang={locale}>`, and pass `locale={Astro.locals.locale}` explicitly to every Astro component and React island (including `<InfoButton client:only="react" locale={locale} />`).
2. **Zero-JS Switcher (`LanguageSwitcher.astro` + `POST /api/locale`):** A compact reusable form in `src/components/LanguageSwitcher.astro` (rendered inside `Topbar.astro` on `/`, `/dashboard`, `/history`, and standalone above the card on `/auth/signin`, `/auth/signup`, `/auth/success`, `/break-input` — omitted on `/exercise-sequence` so active exercise countdowns never restart) submits the target locale and current relative path to `POST /api/locale`, which sets `pomostretch.lang`, strips any stale `lang` query param from the safe relative redirect target, and returns `303 See Other`.
3. **Scalable Exercise Translations (`public.exercise_translation`):** A dedicated `public.exercise_translation (exercise_id, locale, name, description, created_at)` table with composite PK `(exercise_id, locale)`, RLS enabled (`SELECT` for `authenticated` only), and idempotent `ON CONFLICT DO UPDATE` seeding for all 73 `'pl'` rows and 73 `'en'` rows. `exercise-sequence.astro` uses a PostgREST left-joined embedded select filtered by `locale` and resolves each row into the existing `Exercise` shape (with safe fallback to `exercise.name` / `exercise.description`), keeping `rule-engine.ts` untouched.
4. **Canonical Quick-Picks + Backward-Compatible History:** `break-input.astro` submits canonical `QuickPickKey` values (`eyes`, `neck`, `lower_back`, `glutes_hips`, `wrists_hands`, `random`), `POST /api/break-input` redirects validation errors with canonical `?error=empty_input`, and a pure History normalization helper maps both canonical keys and all 10 legacy Polish quick-pick strings (`"Oczy i wzrok"`, `"Tylko kark"`, `"Przerwa"`, etc.) to the active locale.
5. **Bilingual E2E & CI Safety:** Existing Polish E2E specs pin `test.use({ locale: "pl-PL" })` so CI Chromium (`en-US`) preserves full Polish coverage, while a new `tests/e2e/i18n.spec.ts` validates auto-detected English US-01 (`R-15`) and switcher / `?lang=en` link override across auth redirects (`R-16`).

## Critical Implementation Details

- **Timing & lifecycle (Middleware + `?lang=` override):** `src/middleware.ts` must resolve `?lang=pl|en` and write `pomostretch.lang` **before** checking `PROTECTED_ROUTES`. Otherwise an unauthenticated colleague clicking `/dashboard?lang=en` gets redirected to `/auth/signin` with the query param stripped and loses the override.
- **State sequencing (Open-redirect & `?lang=` loop prevention in `POST /api/locale`):** Validate `redirectTo` as a same-origin relative path (`startsWith("/") && !startsWith("//") && !/[\r\n]/.test(value)`, else `"/"`), parse with `new URL(redirectTo, "http://localhost")`, delete the `lang` search param, and redirect to `url.pathname + url.search`. Without deleting `lang`, a user who landed on `/?lang=en` and clicks `PL` would immediately bounce back into English.
- **State sequencing (`HistoryList.tsx` hydration & lint — L18, L21):** `HistoryList.tsx` runs `toLocaleString` during Cloudflare SSR (UTC) and client hydration (local timezone). Guard client-formatted dates behind `isMounted` (`useState(false)` flipped in `useEffect`) with file-level `/* eslint-disable react-hooks/set-state-in-effect */` so CI ESLint (`react-hooks/set-state-in-effect`) and React hydration both stay clean.
- **Creative effort budget (L2, L7):** Phase 3 requires authoring 73 clear, ergonomic, office-safe English exercise titles and descriptions (only 25 titles exist in `exercises-seed.json`, 0 descriptions). Treat Phase 3 copy authoring as dedicated domain writing, not mechanical SQL generation.

---

## Phase 1: Core i18n Infrastructure, Locale Middleware & Switcher Endpoint

### Overview

Establish the shared `Locale` and `QuickPickKey` types, pure TypeScript locale resolution and typed PL/EN translation dictionaries, middleware locale binding, `POST /api/locale` switcher endpoint, and unit tests. Suitable for `/10x-tdd` on the pure logic modules.

### Changes Required:

#### 1. Shared Types & Locals Declaration

**File**: `src/types.ts`

**Intent**: Define canonical `Locale` and `QuickPickKey` union types in the single shared types module required by `AGENTS.md` (L11).

**Contract**: Export `export type Locale = "pl" | "en";`, canonical `export type BodyAreaTag = "eyes" | "neck" | "shoulders" | "lower_back" | "glutes_hips" | "wrists_hands" | "random" | "general";`, and `export type QuickPickKey = Exclude<BodyAreaTag, "shoulders">;` (L17 single source of truth shared by `BODY_AREA_KEYWORD_MAP`, quick-picks, and `translations[locale].bodyAreas`). Keep existing `TimerState`, `Exercise`, and `BreakInputCookie` exports unchanged.

**File**: `src/env.d.ts`

**Intent**: Expose resolved request locale on `Astro.locals` / `context.locals` for every SSR page and API route.

**Contract**: Add `locale: import("./types").Locale;` to `App.Locals` alongside `user` and `supabase`.

#### 2. Pure i18n Core (`src/lib/i18n/`)

**File**: `src/lib/i18n/locale.ts`

**Intent**: Implement pure, deterministic server-side locale resolution, `Accept-Language` parsing, cookie constants, and safe redirect sanitization for `POST /api/locale`.

**Contract**: Export `LOCALE_COOKIE_NAME = "pomostretch.lang"`, `LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365`, `isLocale(value: unknown): value is Locale`, `parseAcceptLanguage(header: string | null | undefined): Locale`, `resolveLocale(params: { queryLang?: string | null; cookieLang?: string | null; acceptLanguage?: string | null }): { locale: Locale; shouldPersistCookie: boolean }`, `extractSameOriginPath(referer: string | null | undefined, requestUrl: string): string | null`, and `sanitizeLocaleRedirect(rawTarget: string | null | undefined): string`.

```ts
// Precedence: valid ?lang= (sets shouldPersistCookie=true) -> valid cookie -> Accept-Language (highest-q matching pl/en; any pl* -> "pl", else "en") -> fallback "en".
// extractSameOriginPath: parses absolute Referer URL; returns url.pathname + url.search only when url.origin === new URL(requestUrl).origin, else null.
// sanitizeLocaleRedirect: accepts relative path starting with "/" and not "//" without CR/LF; strips `lang` query param; falls back to "/".
```

**File**: `src/lib/i18n/translations.ts`

**Intent**: Provide complete, strictly typed Polish and English translation dictionaries covering all 23 UI files (layouts, topbar, landing page, dashboard/timer, break-input, exercise-sequence, sequence-completed, history, info modal, auth pages/forms, dialog/password a11y labels, and error keys), plus pluralization helper for Polish (`1 znak` / `2–4 znaki` / `5+ znaków`) vs English (`1 more character` / `N more characters`).

**Contract**: Export `type Translations` (derived from the Polish dictionary so TypeScript guarantees `en` implements every single key with identical shape, including `quickPicks: Record<QuickPickKey, string>` and `bodyAreas: Record<BodyAreaTag, string>`), `translations: Record<Locale, Translations>`, `getTranslations(locale: Locale): Translations`, and `formatRemainingCharsHint(locale: Locale, remaining: number): string`.

- **Pinned English auth labels** (required so unpinned `tests/e2e/rls-security.spec.ts:30-33,50-52` anchored regexes keep passing): Email field label `"Email"`, Password field label `"Password"` (matches `/^hasło$|^password$/i`), Confirm-password field label `"Confirm password"` (matches `/potwierdź hasło|^confirm password$/i`), `SignUpForm` submit button `"Create account"`, `SignInForm` submit button `"Sign in"`.
- **Pinned English `quickPicks` labels** (shared by `/break-input`, `/history`, `InfoButton`, and `tests/e2e/i18n.spec.ts`): `eyes: "Eyes & vision"`, `neck: "Neck"`, `lower_back: "Lower back"`, `glutes_hips: "Glutes & hips"`, `wrists_hands: "Hands & wrists"`, `random: "Surprise me"`, `general: "General"`.
- Fix the existing Polish typo `"odbyłymi"` → `"odbytymi"` in the History subtitle.

**File**: `src/lib/i18n/index.ts`

**Intent**: Barrel export for `locale.ts` and `translations.ts` so Astro pages and React islands import cleanly from `@/lib/i18n`.

**Contract**: Re-export all public functions and types from `./locale` and `./translations`.

#### 3. Middleware & Switcher API

**File**: `src/middleware.ts`

**Intent**: Resolve locale on every request before auth redirects, persist `?lang=` overrides into the `pomostretch.lang` cookie, and populate `context.locals.locale`.

**Contract**: Call `resolveLocale` at the top of `onRequest` before `PROTECTED_ROUTES` enforcement. When `shouldPersistCookie` is `true`, set `pomostretch.lang` with `{ path: "/", maxAge: LOCALE_COOKIE_MAX_AGE, httpOnly: true, sameSite: "lax", secure: import.meta.env.PROD }`. Assign `context.locals.locale = locale`. Preserve all existing Supabase client, `user`, and `PROTECTED_ROUTES` behavior unchanged.

**File**: `src/pages/api/locale.ts`

**Intent**: Handle Topbar language switcher form submissions without client JS, persisting the user's chosen locale in `pomostretch.lang` and redirecting safely back to the originating page.

**Contract**: Export `export const prerender = false;` and `export const POST: APIRoute`. Public route (no `context.locals.user` gate, since unauthenticated visitors on `/` and `/auth/*` must switch language). Parse `formData()` with Zod (`locale: z.enum(["pl", "en"])`, `redirectTo: z.string().optional()`). On invalid `locale`, return `400` JSON `{ error: "Invalid locale" }`. Compute `const refererPath = extractSameOriginPath(context.request.headers.get("referer"), context.request.url);`. On success, set `pomostretch.lang` cookie (`path: "/"`, `maxAge: LOCALE_COOKIE_MAX_AGE`, `httpOnly: true`, `sameSite: "lax"`, `secure: import.meta.env.PROD`) and return `context.redirect(sanitizeLocaleRedirect(redirectTo ?? refererPath), 303)`. _(Note: Astro SSR `checkOrigin` requires same-origin `Origin` header on form `POST`s — browsers send it automatically; include `Origin` when testing via `curl` or `APIRequestContext`.)_

#### 4. Unit Tests

**File**: `src/lib/i18n/locale.test.ts`

**Intent**: Pin locale precedence, `Accept-Language` quality-weight parsing (`pl-PL,pl;q=0.9,en;q=0.8` → `"pl"`, `en-US,en;q=0.9,pl;q=0.5` → `"en"`, `de-DE` → `"en"`, `null` → `"en"`), `?lang=` override cookie flag, and open-redirect + `lang`-stripping defenses in `sanitizeLocaleRedirect`.

**Contract**: Vitest suite covering all resolution branches, `extractSameOriginPath` (same-origin Referer preserved with query string, cross-origin or malformed Referer returns `null`), and malicious redirect inputs (`//evil.com`, `https://evil.com`, `/\r\n`, `/?lang=en&foo=1` → `/?foo=1`).

**File**: `src/lib/i18n/translations.test.ts`

**Intent**: Guarantee PL and EN dictionary parity (no empty strings) and verify Polish/English pluralization across `1..5` remaining password characters.

**Contract**: Vitest suite asserting recursive key/non-empty value parity between `translations.pl` and `translations.en`, plus `formatRemainingCharsHint` outputs for both locales.

#### 5. Pin Existing Polish E2E Specs to `pl-PL` (moved from Phase 6)

**Files**: `tests/e2e/landing-page.spec.ts`, `tests/e2e/break-input.spec.ts`, `tests/e2e/us-01.spec.ts`

**Intent**: CI (`.github/workflows/ci.yml`) runs `npm run test:e2e` on every push/PR to `main` with default `en-US` Chromium. Pinning before any UI copy changes (Phases 4–5) keeps CI green at every phase commit (L24).

**Contract**: Add `test.use({ locale: "pl-PL" });` at the top of each spec file. Keep `tests/e2e/rls-security.spec.ts` unpinned (tests auth + API JSON contracts cleanly in default `en-US`).

### Success Criteria:

#### Automated Verification:

- Unit tests pass including new `locale.test.ts` and `translations.test.ts`: `npm run test`
- Linting and strict TypeScript checks pass: `npm run lint`
- Astro build succeeds on Cloudflare adapter: `npm run build`
- Existing E2E specs pass with Polish specs pinned to `pl-PL`: `npm run test:e2e`

#### Manual Verification:

- Sending `GET /?lang=en` sets `pomostretch.lang=en` cookie in DevTools; `POST /api/locale` with `locale=pl` and `redirectTo=/?lang=en` redirects `303` to `/` and updates cookie to `pl`
- Visiting `/dashboard?lang=en` while logged out redirects to `/auth/signin` with `pomostretch.lang=en` cookie already persisted

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding to Phase 2.

---

## Phase 2: Domain Layer — Bilingual Errors, Quick-Pick Normalization & English Keywords

### Overview

Make auth errors, config-status warnings, break-input validation, quick-pick normalization (new canonical keys + all 10 legacy Polish values), and English keyword matching fully bilingual with unit tests. Suitable for `/10x-tdd`.

### Changes Required:

#### 1. Bilingual Auth Errors & Config Status

**File**: `src/lib/auth-errors.ts`

**Intent**: Support both Polish and English translations of Supabase/API auth error keys while preserving backward compatibility for single-argument callers.

**Contract**: Change signature to `export function translateAuthError(rawError: string | null | undefined, locale: Locale = "pl"): string | null`. Map all 6 known error keys plus fallback string for both `"pl"` and `"en"`.

**File**: `src/lib/config-status.ts`

**Intent**: Replace module-level Polish-only config warning text with a per-request localized accessor for `Layout.astro`.

**Contract**: Export pure helper `export function buildConfigStatuses(locale: Locale, isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)): ConfigStatus[]` and `export function getMissingConfigs(locale: Locale, isSupabaseConfigured?: boolean): ConfigStatus[]` returning localized `message` and `docsLabel` (sourced from `@/lib/i18n`) for unconfigured services. Separating `isSupabaseConfigured` makes `getMissingConfigs` cleanly unit-testable in plain Vitest without mocking `astro:env/server`. Keep existing `configStatuses` and `missingConfigs` exports delegating to `"pl"` for backward compatibility.

#### 2. Quick-Pick Normalization & Keyword Expansion

**File**: `src/lib/break-input-keywords.ts`

**Intent**: Expand English desk-pain vocabulary and add `"surprise"` (plus `"mix"`, `"shuffle"`, `"anything"`) to `random` so English free-text and quick-pick inputs route accurately without silently falling back to `general`.

**Contract**: Type `BODY_AREA_KEYWORD_MAP` with `satisfies Record<BodyAreaTag, readonly string[]>` (importing `BodyAreaTag` from `@/types` instead of widening to `Record<string, ...>`), and add English stems:

- `eyes`: add `"vision"`, `"sight"`, `"screen"`, `"eye strain"`, `"eyestrain"`, `"blurry"`, `"monitor"`
- `neck`: add `"cervical"`, `"nape"`, `"traps"`, `"headache"`
- `shoulders`: add `"upper back"`, `"scapula"`, `"rotator"`, `"chest"`
- `lower_back`: add `"spine"`, `"spinal"`, `"waist"`, `"posture"`, `"slouch"`
- `glutes_hips`: add `"sciatic"`, `"pelvis"`, `"hamstring"`, `"tailbone"` _(also tighten existing Polish stem `"rwa"` → `"rwa "` so English `"forward"` / `"afterward"` never collide with `glutes_hips`; `"rwa kulszowa"` still matches both `"rwa "` and `"kulszow"`)_
- `wrists_hands`: add `"carpal"`, `"tunnel"`, `"mouse"`, `"keyboard"`, `"typing"`, `"palm"`, `"thumb"`, `"elbow"`, `"tendon"`
- `random`: add `"surprise"`, `"mix"`, `"shuffle"`, `"anything"`
- `general`: add `"everything"`, `"full body"`, `"whole body"`

_Do not add generic modifiers or desk-context words (`"strain"`, `"stiff"`, `"tired"`, `"stretch"`, `"overall"`, `"sitting"`, `"chair"`) to any area: `matchesTags` is OR-based (`src/lib/rule-engine.ts:28-30`), so context words dilute specific areas (e.g., `"neck strain"` → `[eyes, neck]`, `"neck hurts from sitting in my chair"` → `[neck, glutes_hips]`). Inputs with only modifiers still fall back to `general` via FR-012._

Export `QUICK_PICK_KEYS: readonly QuickPickKey[] = ["eyes", "neck", "lower_back", "glutes_hips", "wrists_hands", "random"]` and `LEGACY_QUICK_PICK_MAP: Record<string, QuickPickKey>` mapping all 10 legacy/current Polish quick-pick strings (`"Oczy i wzrok"`, `"Kark i szyja"`, `"Lędźwie i plecy"`, `"Pośladki i biodra"`, `"Dłonie i nadgarstki"`, `"Zaskocz mnie"`, `"Tylko oczy"`, `"Tylko kark"`, `"Ogólne"`, `"Przerwa"`) plus canonical keys to `QuickPickKey`.

**File**: `src/lib/break-input-parser.ts`

**Intent**: Parse both canonical quick-pick keys and PL/EN free-text accurately, including preventing `"upper back"` from falsely triggering `lower_back` via substring `"back"`.

**Contract**: Update `parseBreakInputTags(text: string): string[]` so that:

1. When `textLower` matches `/upper[\s-]+back/`, it adds `"shoulders"` and strips `/upper[\s-]+back/g` before evaluating `lower_back`'s `"back"` keyword (so `"upper back"` → `["shoulders"]`, while `"upper back and lower back"` → `["shoulders", "lower_back"]`).
2. The bare Polish stem `"rece"` is matched on a word boundary (`/\brece\b/`) rather than raw `.includes("rece")`, so English `"recently"` (`"my neck hurts recently"`) never falsely triggers `wrists_hands`.
3. Export `resolveQuickPickKey(value: string): QuickPickKey | null` using `LEGACY_QUICK_PICK_MAP` (case-insensitive trimmed lookup) for History rendering and API canonicalization, plus pure History display helpers `formatSessionInputValue(inputKind: "quick_pick" | "free_text", inputValue: string, locale: Locale): string` and `formatBodyAreaTag(tag: string, locale: Locale): string` (or co-locate in `src/lib/i18n/`) so `HistoryList.tsx` stays declarative and unit-tested.

#### 3. Break-Input API Canonical Contract

**File**: `src/pages/api/break-input.ts`

**Intent**: Decouple server validation error codes and quick-pick persistence from localized Polish sentences.

**Contract**:

- Replace Polish Zod refine message (`:20`) with canonical error code `"empty_input"` so validation failure redirects to `/break-input?error=empty_input`.
- When `quickPick` is submitted and `resolveQuickPickKey(quickPick)` returns a `QuickPickKey`, store `kind = "quick_pick"`, `value = canonicalKey`, and `tags = [canonicalKey]` in `pomostretch.break_input` cookie. Otherwise fall back to `parseBreakInputTags(textToAnalyze)`.
- Keep `prerender = false`, inline `context.locals.user` 401 JSON check, and cookie flags (`path: "/"`, `maxAge: 30 * 60`, `httpOnly: true`, `secure: import.meta.env.PROD`, `sameSite: "lax"`) unchanged.

**File**: `src/pages/break-input.astro`

**Intent**: Map the new canonical `?error=empty_input` code to a human message in the same phase that introduces it, so the page never displays the raw code.

**Contract**: Replace raw `{error}` rendering (`:21`) with `errorParam === "empty_input" ? getTranslations(Astro.locals.locale).breakInput.errors.emptyInput : getTranslations(Astro.locals.locale).breakInput.errors.generic` (rendered only when `errorParam` is present). All other page copy stays as-is until Phase 4.

#### 4. Unit Tests

**File**: `src/lib/auth-errors.test.ts`

**Intent**: Verify both `"pl"` (default and explicit) and `"en"` auth error mappings plus fallback messages.

**Contract**: Keep existing default-Polish assertions passing and add full assertions for all 6 mapped error keys + unknown fallback + null/undefined in both `"pl"` and `"en"`, plus unit assertions for `getMissingConfigs("pl", false)` / `getMissingConfigs("en", false)` / `getMissingConfigs("en", true)` (or in `config-status.test.ts` with `vi.mock("astro:env/server", ...)`).

**File**: `src/lib/break-input-parser.test.ts`

**Intent**: Verify English keyword matching across all body areas, `"surprise me"` → `["random"]`, `"upper back"` / `"upper-back"` → `["shoulders"]` (not `lower_back`), cross-language & modifier collision guards (`"neck strain"` → `["neck"]`, `"stiff neck"` → `["neck"]`, `"tired eyes"` → `["eyes"]`, `"eye strain"` → `["eyes"]`, `"leaning forward hurts my neck"` → `["neck"]`, `"my neck hurts recently"` → `["neck"]`, `"neck hurts from sitting in my chair"` → `["neck"]`), `resolveQuickPickKey` across canonical keys, all 10 legacy Polish labels, and arbitrary free text (`null`), and `formatSessionInputValue` / `formatBodyAreaTag` (verifying `free_text` stays verbatim even when containing `"neck"` or `"oczy"`).

**Contract**: Extend existing Vitest suite with full EN keyword & quick-pick normalization assertions.

### Success Criteria:

#### Automated Verification:

- All unit tests pass (auth errors PL/EN, parser PL/EN + `"surprise me"` + `"upper back"`, quick-pick normalization): `npm run test`
- Linting passes with zero warnings/errors: `npm run lint`
- Astro build succeeds: `npm run build`

#### Manual Verification:

- Submitting an empty form on `/break-input` redirects to `/break-input?error=empty_input`
- Inspecting `pomostretch.break_input` cookie after clicking a quick-pick confirms canonical key storage (verified end-to-end in Phase 4)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding to Phase 3.

---

## Phase 3: Database Migration (`public.exercise_translation`) & Bilingual 73-Exercise Catalog

### Overview

Create the scalable `public.exercise_translation` table with RLS and grants, author and seed clear ergonomic English titles and instructions for all 73 surviving exercises (plus backfill all 73 Polish rows), localize the 7-item fallback catalog, and wire PostgREST left-joined localized catalog loading in `exercise-sequence.astro`. Note per Lessons L2 and L7: writing 73 clear, office-safe English exercise descriptions is dedicated creative/domain work.

### Changes Required:

#### 1. Supabase Schema & 73-Exercise Bilingual Migration

**File**: `supabase/migrations/<YYYYMMDDHHmmss>_create_exercise_translation_table.sql` _(timestamp generated at implementation time via `date +%Y%m%d%H%M%S`)_

**Intent**: Introduce a normalized, multi-locale translation table for `public.exercise` with strict RLS and idempotent upsert seeding for all 73 Polish and 73 English rows without mutating `public.exercise.id` or `UNIQUE (name)`.

**Contract**:

- Schema:
  ```sql
  CREATE TABLE IF NOT EXISTS public.exercise_translation (
    exercise_id uuid NOT NULL REFERENCES public.exercise(id) ON DELETE CASCADE,
    locale text NOT NULL CHECK (locale ~ '^[a-z]{2}$'),
    name text NOT NULL,
    description text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (exercise_id, locale)
  );
  ```
- RLS & Grants (per `AGENTS.md` & Lesson L3):
  - `ALTER TABLE public.exercise_translation ENABLE ROW LEVEL SECURITY;`
  - Drop-if-exists and create `"Allow read access for authenticated users"` `FOR SELECT TO authenticated USING (true)`.
  - `REVOKE ALL ON public.exercise_translation FROM anon;`
  - `GRANT SELECT ON public.exercise_translation TO authenticated;`
- Idempotent Backfill (per Lesson L19):
  - `'pl'` rows: `INSERT INTO public.exercise_translation (exercise_id, locale, name, description) SELECT id, 'pl', name, description FROM public.exercise ON CONFLICT (exercise_id, locale) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;`
  - `'en'` rows: `INSERT INTO public.exercise_translation (exercise_id, locale, name, description) SELECT e.id, 'en', v.name_en, v.description_en FROM (VALUES (...73 rows...)) AS v(pl_name, name_en, description_en) JOIN public.exercise e ON e.name = v.pl_name ON CONFLICT (exercise_id, locale) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;`
  - All 73 `pl_name` values must match the exact 73 surviving Polish names listed in `context/changes/i18n-pl-en/research.md` Section 3 (reusing the 25 verified `name_en` titles from `supabase/exercises-seed.json` and authoring natural ergonomic titles/instructions for all 73 rows, ~80–200 chars each, safe for desk/office execution).
  - Atomic post-seed guard inside migration: add a `DO $$ ... END $$;` check raising an exception (rolling back the migration) if `(SELECT COUNT(*) FROM public.exercise e LEFT JOIN public.exercise_translation t ON t.exercise_id = e.id AND t.locale = 'en' WHERE t.exercise_id IS NULL) > 0` or if `'pl'` and `'en'` counts do not match `SELECT COUNT(*) FROM public.exercise` — preventing silent row loss from any `pl_name` typo.
- PostgREST cache reload: end migration with `NOTIFY pgrst, 'reload schema';`.

#### 2. Bilingual Fallback Catalog & Unit Tests

**File**: `src/lib/exercise-catalog.ts` & `src/lib/exercise-catalog.test.ts`

**Intent**: Provide localized Polish and English versions of all 7 fallback exercises so offline/empty-DB fallback never leaks Polish into an English session, and verify both fallback catalogs plus the 73-row SQL seed offline in Vitest.

**Contract**: Export `export function getFallbackExerciseCatalog(locale: Locale): Exercise[]` returning all 7 fallback exercises (`neck-1`, `neck-2`, `eyes-1`, `shoulders-1`, `general-1`, `glutes-1`, `back-1`) with English `name` and `description` when `locale === "en"`, and Polish when `locale === "pl"`. Keep `export const FALLBACK_EXERCISE_CATALOG: Exercise[] = getFallbackExerciseCatalog("pl");` for backward compatibility. In `src/lib/exercise-catalog.test.ts`, assert PL/EN ID, `duration_seconds`, and `body_areas` parity across all 7 fallback items, FR-022 `selectExercises` coverage for every `QuickPickKey`, and offline verification that the Phase 3 migration SQL file contains all 73 surviving Polish exercise names mapped to non-empty English titles and descriptions.

#### 3. Localized SSR Catalog Query

**File**: `src/pages/exercise-sequence.astro`

**Intent**: Fetch exercises with their `locale`-matched translation from `public.exercise_translation` via PostgREST left join and map them into the existing `Exercise[]` contract with graceful fallback to base columns and clean `strictTypeChecked` types.

**Contract**: Because `src/lib/supabase.ts` uses an untyped `createServerClient` and `eslint.config.js` enforces `strictTypeChecked` on `.astro` files, declare an explicit row interface and strip the nested array before serializing props to the island:

```ts
interface ExerciseTranslationRow {
  locale: string;
  name: string;
  description: string;
}
interface ExerciseWithTranslationRow extends Exercise {
  exercise_translation?: ExerciseTranslationRow[] | null;
}

const locale = Astro.locals.locale;
const { data, error } = await supabase
  .from("exercise")
  .select(
    "id, name, description, duration_seconds, body_areas, image, created_at, exercise_translation(locale, name, description)",
  )
  .eq("exercise_translation.locale", locale);
```

Cast `(data as ExerciseWithTranslationRow[] | null) ?? []` and map each row via `const { exercise_translation, ...base } = row; return { ...base, name: exercise_translation?.[0]?.name ?? base.name, description: exercise_translation?.[0]?.description ?? base.description };`, producing clean `Exercise[]` with zero extra fields. Keep `<ExerciseSequence client:load breakInput={breakInput} catalog={catalog} />` props unchanged in Phase 3 (Phase 4 adds `locale={locale}` when wiring all Astro pages and island prop stubs) so Phase 3 compiles and builds independently.

### Success Criteria:

#### Automated Verification:

- Migration applies cleanly to the **shared** Supabase project (the same project backs `pomo-stretch`, `pomo-stretch-dev`, and CI E2E per `AGENTS.md:35`) via `npx supabase db push` (repo is already linked, `supabase/.temp/`), **before** any Phase 3 code is pushed to `main`; re-running the migration body in the Supabase SQL editor is a no-op (idempotent)
- SQL coverage check returns exact counts (`pl: 73`, `en: 73`, `0` untranslated exercises): enforced automatically by the migration's `DO $$ ... RAISE EXCEPTION ... $$` post-seed guard, offline `exercise-catalog.test.ts` 73-name SQL check, and an authenticated Supabase client `select("locale", { count: "exact" })` check
- RLS verification (per Lesson L3): unauthenticated `anon` REST query to `/rest/v1/exercise_translation?select=*` (using `SUPABASE_KEY`) is rejected (`401`/`403` via `REVOKE ALL FROM anon`), while an authenticated Supabase client session can `SELECT` 73 rows per locale and is denied `INSERT`/`UPDATE`/`DELETE`
- Unit tests, lint, and build pass: `npm run test && npm run lint && npm run build`

#### Manual Verification:

- Spot-check 10–15 English exercise titles and descriptions across all 7 body areas (`eyes`, `neck`, `shoulders`, `lower_back`, `glutes_hips`, `wrists_hands`, `general`) for clarity, natural phrasing, and safe office ergonomics
- Visiting `/exercise-sequence` with `pomostretch.lang=en` renders English exercise titles and instructions from Supabase

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding to Phase 4.

---

## Phase 4: Astro Shell, Landing Page, Auth Pages, Break Input & Language Switcher UI

### Overview

Localize all 11 Astro files (`Layout`, `Topbar`, `Welcome`, `index`, `dashboard`, `break-input`, `exercise-sequence`, `history`, `auth/signin`, `auth/signup`, `auth/success`), add the zero-JS `POST /api/locale` switcher in `Topbar.astro`, switch `break-input.astro` quick-picks to canonical keys, and pass `locale={Astro.locals.locale}` down to every React island.

### Changes Required:

#### 1. Root Layout & Topbar + Switcher

**File**: `src/layouts/Layout.astro`

**Intent**: Bind `<html lang={locale}>` dynamically to `Astro.locals.locale` and localize the default `<title>` and missing-config error banner.

**Contract**: Read `const locale = Astro.locals.locale;` and `const t = getTranslations(locale);`. Set `<html lang={locale}>`. Replace `missingConfigs` with `getMissingConfigs(locale)` and localize `"Uwaga:"` and fallback `"Dokumentacja"`.

**File**: `src/components/LanguageSwitcher.astro` _(new)_

**Intent**: Single zero-JS PL/EN switcher form (`POST /api/locale`) reusable on every page that needs it, because `<Topbar />` is only rendered on `dashboard.astro`, `history.astro`, and `Welcome.astro` (landing) — not on `/auth/*`, `/break-input`, or `/exercise-sequence`.

**Contract**: Read `const locale = Astro.locals.locale;` and `const t = getTranslations(locale);`. Render `<form method="POST" action="/api/locale">` with hidden `redirectTo={Astro.url.pathname + Astro.url.search}` and `PL` / `EN` submit buttons (`name="locale"` with `value="pl"` and `value="en"`, active state via `aria-current="true"` and styled with `cn()`, accessible group label from `t`). Accept optional `class` prop for placement. 0 KB client JS.

**File**: `src/components/Topbar.astro`

**Intent**: Localize all navigation labels and embed `<LanguageSwitcher />` in both authenticated and unauthenticated states, while passing `locale` to `<InfoButton>`.

**Contract**: Read `const locale = Astro.locals.locale;` and `const t = getTranslations(locale);`. Render localized links (`Dashboard`, `Historia`/`History`, `Wyloguj się`/`Sign out`, `Niezalogowany`/`Signed out`, `Zaloguj się`/`Sign in`, `Zarejestruj się`/`Create account`). Render `<LanguageSwitcher />` in both branches. Pass `locale={locale}` to `<InfoButton client:only="react" locale={locale} />` in both authenticated and unauthenticated branches.

#### 2. Landing Page & App Astro Pages

**File**: `src/pages/index.astro` & `src/components/Welcome.astro`

**Intent**: Localize the landing page title and all ~31 marketing/hero/feature/CTA/footer strings so English colleagues see a native English landing experience on first visit.

**Contract**: Read `const locale = Astro.locals.locale;` and `getTranslations(locale)` in both files. Keep all `href` targets flat (`/dashboard`, `/history`, `/auth/signup`, `/auth/signin`) and 0 KB client JS.

**File**: `src/pages/dashboard.astro`

**Intent**: Localize dashboard `<Layout title>` and thread `locale={locale}` to `<PomodoroTimer client:load locale={locale} />`.

**Contract**: Pass `locale={Astro.locals.locale}` to `<PomodoroTimer>`.

**File**: `src/pages/break-input.astro`

**Intent**: Localize page title, heading, quick-pick visible labels, divider, textarea placeholder, submit CTA, and skip link; change quick-pick button `value` attributes to canonical `QuickPickKey` strings; map `?error=empty_input` (and any unknown error fallback) via `getTranslations(locale)`.

**Contract**: Quick-pick buttons submit canonical values: `value="eyes"`, `value="neck"`, `value="lower_back"`, `value="glutes_hips"`, `value="wrists_hands"`, `value="random"`, while rendering localized visible `<span>` text from `t.quickPicks` (may render from a typed `{ key, emoji }[]` array to eliminate 6× copy-pasted `<Button>` markup). Keep the Phase 2 `?error=empty_input` mapping (switch it to the shared `t` instance). Render `<div class="mb-3 flex w-full max-w-lg justify-end"><LanguageSwitcher /></div>` above the card (page has no Topbar; outer wrapper already has `flex-col`). `exercise-sequence.astro` intentionally gets **no** switcher so an active exercise countdown is never restarted by a language toggle.

**File**: `src/pages/exercise-sequence.astro`

**Intent**: Localize page `<Layout title>` and pass `locale={locale}` to `<ExerciseSequence client:load breakInput={breakInput} catalog={catalog} locale={locale} />`.

**Contract**: Preserve the Phase 3 PostgREST `exercise_translation` query and thread `locale` prop to `<ExerciseSequence>`.

**File**: `src/pages/history.astro`

**Intent**: Localize page `<Layout title>`, heading, subtitle (fixing Polish `"odbyłymi"` → `"odbytymi"`), and back link; thread `locale={locale}` to `<HistoryList client:load initialSessions={initialSessions} locale={locale} />`.

**Contract**: Keep `break_session` query unchanged; pass `locale={Astro.locals.locale}` to `<HistoryList>`.

#### 3. Auth Astro Pages

**File**: `src/pages/auth/signin.astro`, `src/pages/auth/signup.astro`, `src/pages/auth/success.astro`

**Intent**: Localize page titles, headings, cross-links, and signup success copy; thread `locale={locale}` to `<SignInForm>` and `<SignUpForm>`.

**Contract**: All three pages read `Astro.locals.locale` and `getTranslations(locale)`. Add `flex-col` to the outer `class="bg-cosmic flex min-h-screen flex-col items-center justify-center p-4"` wrapper (currently missing `flex-col` on all three auth pages, which would otherwise place the switcher horizontally beside the card) and render `<div class="mb-3 flex w-full max-w-sm justify-end"><LanguageSwitcher /></div>` above the card. `signin.astro` passes `locale={locale}` to `<SignInForm client:load serverError={error} locale={locale} />`; `signup.astro` passes `locale={locale}` to `<SignUpForm client:load serverError={error} locale={locale} />`.

#### 4. Island Prop Signatures (Phase-Boundary Type Safety)

**Files**: `src/components/InfoButton.tsx`, `src/components/PomodoroTimer.tsx`, `src/components/ExerciseSequence.tsx`, `src/components/HistoryList.tsx`, `src/components/auth/SignInForm.tsx`, `src/components/auth/SignUpForm.tsx`

**Intent**: Accept `locale?: Locale` (defaulting to `"pl"`) on the 6 island prop interfaces so Phase 4 Astro templates type-check cleanly before Phase 5 translates their internals.

**Contract**: Add `locale?: Locale` to each component's `Props` interface without destructuring it in the function signature yet (or alias `{ locale: _locale = "pl" }` — do **not** name the prop `_locale` on `Props`) so `<Component locale={locale} />` compiles and passes `@typescript-eslint/no-unused-vars` until Phase 5 wires it.

### Success Criteria:

#### Automated Verification:

- Linting and strict TypeScript checks pass: `npm run lint`
- Unit tests pass: `npm run test`
- Astro build succeeds: `npm run build`
- Pinned Polish E2E specs and RLS spec still pass: `npm run test:e2e`

#### Manual Verification:

- Opening `/` with `Accept-Language: en-US` (or `/?lang=en`) renders the entire landing page, Topbar, and `<html lang="en">` in English with zero Polish strings
- Clicking `PL` / `EN` in the language switcher (inside Topbar on `/`, `/dashboard`, `/history`; standalone `LanguageSwitcher` on `/auth/signin`, `/auth/signup`, `/auth/success`, `/break-input`) toggles language cleanly and persists across page refresh. _(Note: Progress step 4.5 says "Topbar" — read it as "language switcher".)_
- Submitting empty `/break-input` shows localized validation error in both PL and EN; clicking any quick-pick writes its canonical key (`eyes`, `neck`, `random`, etc.) into `pomostretch.break_input`

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding to Phase 5.

---

## Phase 5: React Islands Localization & History Hydration Fix

### Overview

Localize all 6 interactive React islands, their child components (`SequenceCompletedCard`, `PasswordToggle`, `dialog`), and `useExerciseSequence` using the `locale` prop threaded from SSR — fixing `SignUpForm` Polish pluralization, `HistoryList` SSR/timezone hydration (`isMounted` + L21 ESLint directive), and locale-adaptive History quick-pick/tag/kind rendering.

### Changes Required:

#### 1. Pomodoro Timer Island

**File**: `src/components/PomodoroTimer.tsx`

**Intent**: Localize all timer states (idle, active, expired), buttons, `aria-label`s, `localStorage` warning toast, `window.confirm` abandon dialog, and `window.document.title` (`"(00:00) Break!"` / `"(00:00) Przerwa!"`).

**Contract**: Consume `locale: Locale = "pl"` via `const t = getTranslations(locale)`. Include `t.timer.expiredDocumentTitle` in `calculateTime`'s `useCallback` dependency array so `react-hooks/exhaustive-deps` and `react-compiler/react-compiler` (`"error"` in `eslint.config.js`) pass cleanly, and reuse `formatDuration(Math.ceil(ms / 1000))` from `@/lib/time-utils` in place of the two duplicated inline `padStart` formatters (`:58-62`, `:131-136`). Preserve L18 `isMounted` skeleton guard and L12 `clearStoredTimer()` / inline remaining-time math unchanged.

#### 2. Exercise Sequence Island, Completed Card & Hook

**File**: `src/components/hooks/useExerciseSequence.ts`

**Intent**: Use localized fallback catalog (`getFallbackExerciseCatalog(locale)`) when DB catalog is empty and replace hardcoded Polish `"Przerwa"` fallback (`:103`) with canonical `"general"`.

**Contract**: Add `locale: Locale` to `UseExerciseSequenceProps`. Replace `FALLBACK_EXERCISE_CATALOG` reference at `:32` with `getFallbackExerciseCatalog(locale)`. Change `:103` to `input_value: breakInput.value || "general"`.

**File**: `src/components/ExerciseSequence.tsx` & `src/components/SequenceCompletedCard.tsx`

**Intent**: Localize loading state, exercise counter (`Exercise {n} of {total}` / `Ćwiczenie {n} z {total}`), illustration loading/empty captions, Done/Skip buttons, and all post-sequence summary & idle-break labels.

**Contract**: Pass `locale` from `ExerciseSequence` to `useExerciseSequence` and `SequenceCompletedCard`. Keep existing `isMounted` guard and state machine transitions unchanged.

#### 3. History Island & Hydration Guard

**File**: `src/components/HistoryList.tsx`

**Intent**: Localize all History UI copy, `alert`/`confirm` dialogs, `input_kind` badges, derived `#tag` labels, and quick-pick display labels (both new canonical keys and all 10 legacy Polish quick-picks), while keeping `free_text` inputs and user `note`s verbatim and fixing the SSR/client `toLocaleString` timezone hydration mismatch.

**Contract**:

- Add file-level `/* eslint-disable react-hooks/set-state-in-effect */` (per Lesson L21) and `isMounted` guard (`useState(false)` flipped in `useEffect`) around `new Date(session.created_at).toLocaleString(locale === "pl" ? "pl-PL" : "en-US", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })`; render a neutral placeholder (`"..."`) during SSR so Cloudflare UTC never clashes with browser local timezone (L18).
- Delegate display formatting to the pure, unit-tested helpers from Phase 2 (`formatSessionInputValue(session.input_kind, session.input_value, locale)` and `formatBodyAreaTag(tag, locale)`): `quick_pick` resolves canonical + all 10 legacy Polish strings to `t.quickPicks[key]` (falling back to `session.input_value` if unrecognized), while `free_text` renders `session.input_value` verbatim.
- Render localized `input_kind` label (`t.history.inputKind[session.input_kind]`) and localized body-area `#tag` labels instead of raw DB enum strings.

#### 4. Info Modal & Dialog Primitive

**File**: `src/components/ui/dialog.tsx`

**Intent**: Allow callers to pass a localized accessible close label instead of hardcoded English `"Close"`.

**Contract**: Add optional `closeLabel?: string` (default `"Close"`) to `DialogContent` (`:42-44`, used at `:63`) and `DialogFooter` (`:86-88`, used at `:98`).

**File**: `src/components/InfoButton.tsx`

**Intent**: Localize the info button `aria-label`, modal title, description, workflow steps, feature highlights, tip (`"Surprise me"` / `"Zaskocz mnie"`), MVP note, and `DialogContent` `closeLabel`.

**Contract**: Consume `locale: Locale = "pl"` via `getTranslations(locale)` and pass `closeLabel={t.common.close}` to `<DialogContent>`.

#### 5. Auth Forms & Password Toggle

**File**: `src/components/auth/PasswordToggle.tsx`

**Intent**: Replace hardcoded English `aria-label` (`:14`) with localized labels passed from parent auth forms.

**Contract**: Add `showLabel: string; hideLabel: string;` to `PasswordToggleProps` and set `aria-label={visible ? hideLabel : showLabel}`.

**File**: `src/components/auth/SignInForm.tsx` & `src/components/auth/SignUpForm.tsx`

**Intent**: Localize all labels, placeholders (`you@example.com` / `ty@przyklad.pl`), client-side validation messages, pending/submit button labels (`"Sign in"` / `"Create account"` in EN), `PasswordToggle` labels, `translateAuthError(serverError, locale)`, and `SignUpForm` remaining-character hint via `formatRemainingCharsHint(locale, remaining)`.

**Contract**: Preserve `new FormData(e.currentTarget)` reading in `validate`/`handleSubmit` (per Lesson L22) so Playwright/SSR hydration races cannot regress.

### Success Criteria:

#### Automated Verification:

- Linting and strict TypeScript checks pass: `npm run lint`
- All unit tests pass: `npm run test`
- Astro build succeeds: `npm run build`
- Pinned Polish E2E specs and RLS spec still pass: `npm run test:e2e`

#### Manual Verification:

- Walk the full flow in English (`/` → `/auth/signup` → `/auth/signin` → `/dashboard` → `/break-input` → `/exercise-sequence` → `/history` → Info modal) and verify zero Polish strings, proper English pluralization on signup password hint, English `document.title`, and zero React hydration warnings in browser DevTools console
- Switch to Polish in `/history` and confirm both newly created English quick-pick breaks and pre-existing Polish quick-pick breaks render in Polish, while free-text inputs and notes stay verbatim

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding to Phase 6.

---

## Phase 6: Test Plan Update, Playwright E2E Alignment & Bilingual E2E Coverage (`R-15`, `R-16`)

### Overview

Register new i18n risks (`R-15`, `R-16`) in `test-plan.md`, update PRD Non-Goal #15 note, pin existing Polish E2E specs to `pl-PL` so CI's `en-US` Chromium stays green, and add dedicated English + language-switcher E2E coverage (`tests/e2e/i18n.spec.ts`) via `/10x-e2e`.

### Changes Required:

#### 1. Foundation Docs Alignment

**File**: `context/foundation/test-plan.md`

**Intent**: Register numbered i18n risk IDs per Lesson L6 so every new E2E test maps 1:1 to a risk ID.

**Contract**: Append two entries to the Risk Register table:

- `R-15` (High, Order 1): Auto-detected English visitor (`Accept-Language: en-US`) lands in Polish or encounters Polish strings/exercises during full US-01 Pomodoro cycle (`tests/e2e/i18n.spec.ts`).
- `R-16` (Med, Order 2): PL/EN Topbar switcher or `?lang=en` shared link override fails to persist across auth redirects (`PROTECTED_ROUTES`) or fails to adapt quick-pick labels in Break History (`tests/e2e/i18n.spec.ts`).

**File**: `context/foundation/prd.md`

**Intent**: Document that MVP Non-Goal #15 (`prd.md:214`) is now lifted by `context/changes/i18n-pl-en/`.

**Contract**: Annotate item 15 in `## Non-Goals` as lifted post-MVP by `i18n-pl-en` (PL + EN bilingual support).

#### 2. Polish E2E Pinning (done in Phase 1)

**Files**: `tests/e2e/landing-page.spec.ts`, `tests/e2e/break-input.spec.ts`, `tests/e2e/us-01.spec.ts`

**Intent**: Pinning moved to Phase 1 §5 so CI stays green through Phases 4–5. Here, only confirm the pins are still present and update any Polish copy assertions affected by Phase 4–5 copy edits (e.g., the `"odbytymi"` typo fix).

**Contract**: No new pinning work; `rls-security.spec.ts` stays unpinned.

#### 3. Dedicated English & Switcher E2E Spec

**File**: `tests/e2e/helpers/auth.ts` _(new shared helper)_ & `tests/e2e/i18n.spec.ts`

**Intent**: Extract the duplicated 35-line L22 `signUpAndSignIn` Playwright helper into `tests/e2e/helpers/auth.ts` (avoiding a 4th copy-paste across E2E specs) and protect `R-15` and `R-16` with resilient, L22/L23-compliant Playwright browser + API tests.

**Contract**: Header `// Covers R-15, R-16` in `tests/e2e/i18n.spec.ts`. Include two tests (`test.setTimeout(60_000)`):

1. **R-15 — Auto-detected English (`en-US`) full US-01 cycle:** With explicit `locale: "en-US"`, open `/` → verify `<html lang="en">` and English hero/CTA → `signUpAndSignIn` → start Pomodoro on `/dashboard` → click early break → click `"Neck"` quick-pick (exact pinned EN label from `translations.en.quickPicks.neck`) → assert structural English counter `/^Exercise 1 of \d+$/` (L23) and verify exercise title/description has no Polish diacritics (`/[ąćęłńóśźż]/i`) or Polish UI chrome → complete all exercises → return to dashboard → open `/history` and verify the saved quick-pick renders as `"Neck"`. Also assert via unauthenticated `request` that `/rest/v1/exercise_translation?select=*` is denied to `anon` (L3).
2. **R-16 — Language switcher persistence, `?lang=en` link override across auth redirect & legacy History adaptation:** Start with `locale: "pl-PL"` → open `/dashboard?lang=en` while logged out → assert redirect to `/auth/signin` renders in **English** (`<html lang="en">`) → toggle to `PL` via `LanguageSwitcher` on `/auth/signin` → verify `<html lang="pl">`, Polish heading, and stripped `lang` query param persist across `page.reload()` → toggle back to `EN` → sign in (or reuse authenticated user), seed a legacy Polish quick-pick row (`input_kind: "quick_pick", input_value: "Kark i szyja"`) and a free-text row (`input_kind: "free_text", input_value: "bolą mnie plecy"`) via `POST /api/session-history` (with `Origin`), verify `/history` in `EN` renders `"Neck"` alongside verbatim `"bolą mnie plecy"`, and toggle to `PL` in Topbar to verify it adapts back to `"Kark i szyja"` while free-text remains verbatim.

### Success Criteria:

#### Automated Verification:

- Linting passes: `npm run lint`
- All unit tests pass: `npm run test`
- All 5 Playwright E2E specs pass (3 Polish + RLS + new `i18n.spec.ts`): `npm run test:e2e`
- Production build succeeds: `npm run build`

#### Manual Verification:

- Deploy to dev worker first (`npm run build && npx wrangler deploy --name pomo-stretch-dev` per `AGENTS.md` / L13), open `https://pomo-stretch-dev.michal3run.workers.dev/?lang=en` in an incognito window, and verify the full English colleague experience end-to-end
- Verify existing production/dev account History shows legacy Polish quick-picks cleanly in both English and Polish when toggled
- After dev sign-off, deploy to production (`npx wrangler deploy`)

**Implementation Note**: After completing this phase and all automated verification passes, run `/10x-impl-review i18n-pl-en`, verify on `pomo-stretch-dev` before production, and close with `/10x-archive i18n-pl-en`.

---

## Testing Strategy

### Unit Tests (`vitest`):

- `src/lib/i18n/locale.test.ts`: precedence (`?lang=` > cookie > `Accept-Language` > `"en"`), `Accept-Language` q-weights, `extractSameOriginPath`, `sanitizeLocaleRedirect` open-redirect & `?lang=` stripping.
- `src/lib/i18n/translations.test.ts`: PL/EN key parity, non-empty strings, pinned EN auth/quick-pick labels, Polish/English pluralization (`formatRemainingCharsHint`).
- `src/lib/auth-errors.test.ts`: all 6 PL + EN auth error mappings, fallbacks, and `buildConfigStatuses` / `getMissingConfigs` PL/EN output.
- `src/lib/break-input-parser.test.ts`: English desk-pain keywords, `"surprise me"` → `["random"]`, `"upper back"` / `"upper-back"` → `["shoulders"]` (not `lower_back`), modifier & cross-language stem collision guards (`"neck strain"`, `"stiff neck"`, `"leaning forward hurts my neck"`, `"my neck hurts recently"`, `"neck hurts from sitting in my chair"`), `resolveQuickPickKey` on canonical + all 10 legacy Polish quick-pick strings, and `formatSessionInputValue` / `formatBodyAreaTag` (including `free_text` verbatim guard).
- `src/lib/exercise-catalog.test.ts`: PL/EN parity and FR-022 `selectExercises` coverage on `getFallbackExerciseCatalog`, plus offline verification that the Phase 3 SQL migration covers all 73 surviving Polish exercise names with non-empty English translations.

### Integration / E2E Tests (`playwright`):

- Existing Polish E2E coverage preserved via `test.use({ locale: "pl-PL" })` (`landing-page.spec.ts`, `break-input.spec.ts`, `us-01.spec.ts`) + `rls-security.spec.ts` (API JSON stays English).
- New `tests/e2e/i18n.spec.ts` covering `R-15` (auto-detected `en-US` full US-01 cycle + History) and `R-16` (`?lang=en` across `PROTECTED_ROUTES` redirect + Topbar switcher persistence across reloads).

### Manual Testing Steps:

1. Open `pomo-stretch-dev` in an English-locale incognito browser and walk landing → signup → timer → break-input (both quick-pick and English free-text like `"stiff upper back and sore wrists"`) → 3 exercises → history.
2. Open `pomo-stretch-dev` in a Polish-locale browser (or toggle `PL`) on an account with pre-existing Polish History rows and verify seamless toggling between PL and EN.
3. Open `https://pomo-stretch-dev.michal3run.workers.dev/?lang=en` from a Polish browser, verify English landing, then click `PL` in Topbar and confirm the URL no longer traps the user in `?lang=en`.

## Performance Considerations

- Zero third-party i18n runtime libraries; pure static TypeScript dictionaries add negligible bundle size (<10 KB gzipped) and zero network latency.
- PostgREST embedded join `exercise(..., exercise_translation(locale, name, description))` over 73 rows uses the composite PK `(exercise_id, locale)` index and stays well within the `< 1.5s p95` break-loading guardrail (NFR-1 / G1).

## Migration Notes

- Apply `supabase/migrations/<YYYYMMDDHHmmss>_create_exercise_translation_table.sql` with `npx supabase db push` to the single shared Supabase project **before** pushing Phase 3 code to `main` (CI E2E runs against the same project) and before any `wrangler deploy`. The migration is purely additive (new table + policies + seed), so currently deployed code is unaffected by applying it early.
- Rollback / failure behavior: `public.exercise.name` and `public.exercise.description` remain intact. If a translation row is missing for an exercise, the left-joined row falls back to base Polish columns. If the `exercise_translation` table/relationship is **missing entirely**, the PostgREST embedded select fails as a whole (`PGRST200`), `catalog` becomes `[]`, and `useExerciseSequence` falls back to the 7-item `getFallbackExerciseCatalog(locale)` — no crash, but a degraded catalog. Code rollback (`wrangler rollback`) does not undo the migration; dropping the table is safe because nothing else references it.
- Existing `break_session` rows require zero SQL backfill because `HistoryList.tsx` normalizes all 10 legacy Polish `input_value` strings at render time via `formatSessionInputValue` / `resolveQuickPickKey`.
- Default-locale behavior change (accepted): Polish developers running `en-US` browser locales who do not yet have a `pomostretch.lang` cookie will initially see English after deploy until clicking `PL` once in the switcher (which persists `pomostretch.lang=pl` for 1 year).

## References

- Frame brief: `context/changes/i18n-pl-en/frame.md`
- Research inventory: `context/changes/i18n-pl-en/research.md`
- Repository guidelines: `AGENTS.md`
- Recurring lessons: `context/foundation/lessons.md` (L2, L3, L6, L7, L11, L12, L13, L14, L15, L17, L18, L19, L20, L21, L22, L23, L24)
- Risk register: `context/foundation/test-plan.md`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Core i18n Infrastructure, Locale Middleware & Switcher Endpoint

#### Automated

- [x] 1.1 Unit tests pass including new locale.test.ts and translations.test.ts (`npm run test`) — 5b485f3
- [x] 1.2 Linting and strict TypeScript checks pass (`npm run lint`) — 13f1a90
- [x] 1.3 Astro build succeeds on Cloudflare adapter (`npm run build`) — 13f1a90
- [x] 1.6 Existing E2E specs pass with Polish specs pinned to `pl-PL` (`npm run test:e2e`) — 13f1a90

#### Manual

- [ ] 1.4 Verify `?lang=en` sets `pomostretch.lang=en` cookie and `POST /api/locale` strips stale `lang` param on 303 redirect
- [ ] 1.5 Verify logged-out `/dashboard?lang=en` persists `pomostretch.lang=en` across `/auth/signin` redirect

### Phase 2: Domain Layer — Bilingual Errors, Quick-Pick Normalization & English Keywords

#### Automated

- [x] 2.1 All unit tests pass for bilingual auth errors, English keywords, and quick-pick normalization (`npm run test`) — 16aaaf7
- [x] 2.2 Linting passes with zero warnings/errors (`npm run lint`) — 16aaaf7
- [x] 2.3 Astro build succeeds (`npm run build`) — 16aaaf7

#### Manual

- [ ] 2.4 Verify empty `/break-input` form submission redirects to `/break-input?error=empty_input`
- [ ] 2.5 Verify `pomostretch.break_input` cookie stores canonical quick-pick key after quick-pick POST

### Phase 3: Database Migration (`public.exercise_translation`) & Bilingual 73-Exercise Catalog

#### Automated

- [x] 3.1 Migration applies cleanly and is idempotent on re-run — e723327
- [x] 3.2 SQL coverage check confirms 73 `pl` and 73 `en` rows with 0 missing English translations — e723327
- [x] 3.3 RLS verification confirms `anon` is denied and `authenticated` has read-only `SELECT` access — e723327
- [x] 3.4 Unit tests, lint, and build pass (`npm run test && npm run lint && npm run build`) — e723327

#### Manual

- [ ] 3.5 Spot-check 10–15 English exercise titles and descriptions across all 7 body areas for clarity and safe ergonomics
- [ ] 3.6 Verify `/exercise-sequence` with `pomostretch.lang=en` renders English exercise titles and instructions from Supabase

### Phase 4: Astro Shell, Landing Page, Auth Pages, Break Input & Language Switcher UI

#### Automated

- [x] 4.1 Linting and strict TypeScript checks pass (`npm run lint`) — db47f05
- [x] 4.2 Unit tests pass (`npm run test`) — db47f05
- [x] 4.3 Astro build succeeds (`npm run build`) — db47f05
- [x] 4.7 Pinned Polish E2E specs and RLS spec still pass (`npm run test:e2e`) — db47f05

#### Manual

- [ ] 4.4 Verify `/` with `Accept-Language: en-US` or `/?lang=en` renders full English landing, Topbar, and `<html lang="en">`
- [ ] 4.5 Verify Topbar `PL`/`EN` switcher toggles and persists across reloads on public and protected pages
- [ ] 4.6 Verify empty `/break-input` shows localized error and quick-picks write canonical keys to `pomostretch.break_input`

### Phase 5: React Islands Localization & History Hydration Fix

#### Automated

- [x] 5.1 Linting and strict TypeScript checks pass (`npm run lint`) — 52e291d
- [x] 5.2 All unit tests pass (`npm run test`) — 52e291d
- [x] 5.3 Astro build succeeds (`npm run build`) — 52e291d
- [x] 5.6 Pinned Polish E2E specs and RLS spec still pass (`npm run test:e2e`) — 52e291d

#### Manual

- [ ] 5.4 Walk full flow in English (`/` through `/history` and Info modal) with zero Polish leaks and zero hydration warnings
- [ ] 5.5 Toggle between PL and EN in `/history` and confirm new + legacy quick-picks adapt while free-text and notes stay verbatim

### Phase 6: Test Plan Update, Playwright E2E Alignment & Bilingual E2E Coverage (`R-15`, `R-16`)

#### Automated

- [x] 6.1 Linting passes (`npm run lint`)
- [x] 6.2 All unit tests pass (`npm run test`)
- [ ] 6.3 All 5 Playwright E2E specs pass including `tests/e2e/i18n.spec.ts` (`npm run test:e2e`)
- [x] 6.4 Production build succeeds (`npm run build`)

#### Manual

- [ ] 6.5 Deploy to `pomo-stretch-dev` (`--name pomo-stretch-dev`) and verify full English colleague journey in incognito
- [ ] 6.6 Verify legacy Polish History rows adapt cleanly in both PL and EN on `pomo-stretch-dev`
- [ ] 6.7 Deploy to production (`npx wrangler deploy`) after dev verification passes
