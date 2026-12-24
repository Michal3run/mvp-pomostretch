# Bilingual Polish & English Support (i18n-pl-en) — Plan Brief

> Full plan: `context/changes/i18n-pl-en/plan.md`
> Frame brief: `context/changes/i18n-pl-en/frame.md`
> Research: `context/changes/i18n-pl-en/research.md`

## What & Why

> **The actual problem to plan around is**: PomoStretch needs a full-stack bilingual (PL + EN) slice — not just UI string translation — covering (1) server-resolved locale detection/switching/link-override across Astro SSR and 6 React islands, (2) full English authoring for all 73 DB exercises + 7 fallback exercises, (3) decoupling quick-pick persistence, keyword parsing (`"surprise"` gap), and auth/API error mapping from Polish display strings, and (4) bilingual Playwright/Vitest test alignment so CI (`en-US` Chromium) stays green.

## Starting Point

PomoStretch is a production-deployed Astro 6 SSR + React 19 + Supabase + Cloudflare Workers MVP with inline Polish copy across 23 files, 73 Polish-only DB exercises (0 English descriptions), Polish-bound quick-pick persistence in `break_session.input_value`, no locale routing/cookie infrastructure, and 3 Polish-only Playwright specs running on unpinned `en-US` Chromium in CI.

## Desired End State

English-speaking colleagues opening the live URL (or `/?lang=en`) automatically land in English and complete the full Pomodoro, break-input, 73-exercise sequence, and History flow with zero Polish leaks. Polish users keep full Polish support (auto-detected from `pl*` browsers or toggled via the Topbar switcher), and standard quick-picks in History (both new and legacy Polish rows) adapt to whichever language is active.

## Key Decisions Made

| Decision                | Choice                                                                                 | Why (1 sentence)                                                                                                                                            | Source |
| ----------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Language scope          | Full bilingual PL + EN                                                                 | Both Polish and English colleagues must use the app natively without dropping Polish.                                                                       | Frame  |
| Exercise catalog scope  | All 73 DB exercises + 7 fallback                                                       | English colleagues get parity with the full catalog, not a reduced subset.                                                                                  | Frame  |
| Entry behavior          | Auto-detect + Topbar switcher + `?lang=` override                                      | Gives effortless first-visit detection while allowing manual switching and shareable English links.                                                         | Frame  |
| Routing & persistence   | Flat routes + middleware (`?lang=` → cookie → `Accept-Language` → `"en"`)              | Preserves all 13+ root-relative redirects, `PROTECTED_ROUTES`, and E2E URLs with zero SSR flash (L18).                                                      | Plan   |
| Unknown-locale fallback | Fallback to `"en"`                                                                     | International colleagues on non-PL/EN browsers (e.g., `de-DE`) land in English; Polish devs on `en-US` browsers click `PL` once (1-year cookie).            | Plan   |
| Language switcher       | Reusable zero-JS `LanguageSwitcher.astro` (`POST /api/locale`, 303, strips `lang`)     | Works in `Topbar` (`/`, `/dashboard`, `/history`) and standalone on `/auth/*` + `/break-input` (omitted on `/exercise-sequence`) with zero hydration flash. | Plan   |
| Exercise DB storage     | New `public.exercise_translation (exercise_id, locale, name, description)` table       | Scales cleanly to 3+ languages later while preserving `exercise.id`, `UNIQUE(name)`, and fallback safety.                                                   | Plan   |
| Errors & History dates  | Canonical `?error=empty_input` + `HistoryList` `isMounted` date guard + EN API JSON    | Cleanly separates error codes from copy, fixes UTC vs local-TZ hydration mismatch, and keeps RLS E2E green.                                                 | Plan   |
| E2E testing strategy    | Pin existing 3 Polish specs to `pl-PL` + new `tests/e2e/i18n.spec.ts` (`R-15`, `R-16`) | Keeps full Polish regression coverage and verifies the real `en-US` colleague journey without doubling CI load.                                             | Plan   |

## Scope

**In scope:** Server-side locale middleware & `POST /api/locale`; typed PL/EN dictionaries across all 23 UI/TS files; `public.exercise_translation` migration + 73 English exercise translations + 7 fallback translations; canonical quick-pick keys + legacy History mapping; expanded English keyword parser (`"surprise"`, `"upper back"`, desk-pain terms); Playwright PL pinning + English/switcher E2E tests (`R-15`, `R-16`).

**Out of scope:** URL-prefix routing (`/en/`), third-party i18n libraries, 3+ UI languages today, redrawing 2 breathing SVGs, translating user free-text/notes or JSON API errors, custom timer/sound features.

## Architecture / Approach

```
Request (?lang= / Cookie / Accept-Language)
  → src/middleware.ts (sets pomostretch.lang cookie before auth redirect → context.locals.locale)
  → Astro SSR pages/Layout/Topbar (<html lang={locale}> + POST /api/locale switcher + left-joined exercise_translation)
  → 6 React islands receive explicit locale prop (pure TS dictionaries in src/lib/i18n/, zero localStorage locale)
  → Canonical QuickPickKey persisted to break_session.input_value; History normalizes canonical + 10 legacy PL labels
```

## Phases at a Glance

| Phase                                   | What it delivers                                                                                                                                      | Key risk                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1. Core i18n, Middleware & Switcher API | Shared types, `resolveLocale`, typed PL/EN dictionaries, middleware binding, `POST /api/locale`, unit tests                                           | `?lang=` lost on auth redirect or `?lang=` loop when toggling back              |
| 2. Domain Layer & Keywords              | Bilingual `auth-errors`, `getMissingConfigs`, canonical `?error=empty_input`, `"surprise"`/`"upper back"` parser + legacy quick-pick map              | Substring collisions in `break-input-parser.ts`                                 |
| 3. DB Migration & 73-Exercise Catalog   | `public.exercise_translation` with RLS, 73 PL + 73 EN translations, bilingual fallback catalog, PostgREST left-join query                             | Ergonomic copy quality across 73 exercises (L2/L7) & RLS grants (L3)            |
| 4. Astro Shell, Pages & Switcher UI     | All 11 `.astro` files localized, `LanguageSwitcher.astro` in Topbar + `/auth/*` + `/break-input`, canonical quick-picks, `locale` threaded to islands | Flex layout alignment on `/auth/*` & type safety at Astro→React island boundary |
| 5. React Islands & History Hydration    | All 6 islands + children localized, Polish pluralization fix, `HistoryList` `isMounted` date guard & legacy quick-pick labels                         | React hydration mismatch or ESLint `set-state-in-effect` CI failure (L18/L21)   |
| 6. Tests, E2E Alignment & Rollout       | `R-15`/`R-16` in `test-plan.md`, PL E2E pinning, `tests/e2e/i18n.spec.ts`, dev deploy (`pomo-stretch-dev`) → prod                                     | CI `en-US` Chromium breakage or Supabase auth signup flake (L22)                |

**Prerequisites:** Supabase migration access (local/dev/prod) and `SUPABASE_URL`/`SUPABASE_KEY` configured for E2E verification.
**Estimated effort:** ~3–4 sessions across 6 phases (~5–7h coding/testing + ~2–3h creative English authoring & review for the 73 exercises per L2/L7).

## Open Risks & Assumptions

- **Supabase migration ordering:** Dev, prod, and CI share one Supabase project — apply the Phase 3 migration (`npx supabase db push`, additive) before pushing Phase 3 code. Missing translation rows fall back to Polish base columns; a missing table degrades to the 7-item fallback catalog.
- **Mid-sequence language switch:** `/exercise-sequence` intentionally has no switcher (no Topbar), so an active countdown is never restarted by a toggle. The switcher lives in Topbar (`/`, `/dashboard`, `/history`) and as standalone `LanguageSwitcher.astro` on `/auth/*` and `/break-input`.

## Success Criteria (Summary)

- English-browser colleague lands on English `/` (or via `/?lang=en`), completes US-01 with English exercise instructions, and sees English History entries with zero Polish leaks.
- Polish users retain full Polish UI & exercises; toggling `PL`/`EN` persists across reloads and adapts standard quick-picks in History (including legacy Polish rows).
- `npm run lint`, `npm run test`, `npm run test:e2e` (5 specs), and `npm run build` are all green locally and in CI, verified on `pomo-stretch-dev` before production.
