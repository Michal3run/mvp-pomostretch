# Frame Brief: Bilingual Polish & English Support (i18n-pl-en)

> Framing step before `/10x-research` / `/10x-plan`. This document captures what is _actually_
> at issue, separated from what was initially assumed.

## Reported Observation

PomoStretch is currently Polish-only, so the user cannot share the link with their English-speaking colleagues.

## Initial Framing (preserved)

- **User's stated cause or approach**: Being Polish-only is the main issue blocking sharing the app, and fixing it will require many changes across the codebase.
- **User's proposed direction**: Add bilingual Polish + English support across the app.
- **Pre-dispatch narrowing**: Both Polish and English users need to use the app comfortably in their own language with English colleagues landing cleanly in English; language is the sole blocker (auth, timer, exercises, and history are ready to share).

## Dimension Map

The observation and scope constraints intersect four dimensions in this codebase:

1. **UI Copy & Astro/React SSR Boundary** — hardcoded Polish inline across `.astro` pages and `.tsx` islands, `<html lang>` mismatch, date formatting, and SSR/hydration constraints (L11, L18) ← _initial framing_
2. **Entry-Point, Routing & Locale Persistence for Shared Links** — first-visit English landing, PL/EN switching, and preserving locale across `middleware.ts`, `PROTECTED_ROUTES`, and 13+ server/client redirects
3. **Data, Database & Domain Layer** — Supabase `exercise` catalog (73 rows), fallback catalog, `break_session.input_value` quick-pick persistence, keyword parser, and API/auth error responses
4. **Tests, CI & Foundation Docs** — Playwright/Vitest hardcoded Polish assertions, CI Chromium default `en-US` locale, and PRD Non-Goal #15

## Hypothesis Investigation

| Hypothesis                                                                                                                                                         | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Verdict    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| **1. UI Copy & SSR Boundary** — Polish text is scattered across SSR shells and independent React islands without i18n infra                                        | 23 files with inline Polish (11 `.astro`, 9 `.tsx`, 3 `.ts`); `Layout.astro:14` hardcodes `<html lang="en">` on Polish UI; 6 independent React islands (`InfoButton` is `client:only="react"`, 5 are `client:load`, no shared React context); `HistoryList.tsx:97` hardcodes `toLocaleString("pl-PL")`; `localStorage`-only locale would violate L18 (SSR flash/hydration mismatch)                                                                                                                                                                                                                                                                                                          | **STRONG** |
| **2. Routing & Link-Sharing** — Zero locale resolution/persistence exists and root-relative redirects drop URL-only state                                          | `astro.config.mjs:10-27` has no i18n config; `src/middleware.ts:4,19-21` checks flat `PROTECTED_ROUTES` and redirects to `/auth/signin`; 13+ hardcoded root-relative redirects/navigations (`api/auth/*`, `api/break-input.ts`, `PomodoroTimer.tsx`, `useExerciseSequence.ts`, `Topbar.astro`, `Welcome.astro`); `Topbar.astro` has no language switcher                                                                                                                                                                                                                                                                                                                                     | **STRONG** |
| **3. Data, DB & Domain Layer** — Translating UI chrome alone leaves Polish exercises, Polish server errors, frozen Polish history, and a broken English quick-pick | `public.exercise` has **73 surviving Polish-only rows** (`25 + 10 + 38` across 3 migrations, `UNIQUE (name)` on Polish `name`), **0/73** English descriptions (`exercises-seed.json` is unused at runtime and has `name_en` for only 25/73); `FALLBACK_EXERCISE_CATALOG` (`src/lib/exercise-catalog.ts:3-67`) is 7 Polish rows; `break-input.astro:29-79` submits localized Polish labels verbatim → stored in `break_session.input_value` (`useExerciseSequence.ts:103` fallback `"Przerwa"`); `break-input-keywords.ts:62` lacks `"surprise"` (would misroute `"Surprise me"` → `general`); `auth-errors.ts:1-12`, `config-status.ts:15,17`, `api/break-input.ts:20` return Polish strings | **STRONG** |
| **4. Tests, CI & Foundation Docs** — Auto-detecting browser locale will immediately break CI E2E specs                                                             | `playwright.config.ts:10-19` and `.github/workflows/ci.yml` set no browser locale → CI Chromium runs `en-US`; 3 of 4 E2E specs (`landing-page.spec.ts`, `break-input.spec.ts`, `us-01.spec.ts`) assert strictly Polish copy and unprefixed URLs; `auth-errors.test.ts:5-18` pins single-arg Polish output; `prd.md:214` Non-Goal #15 explicitly notes post-MVP trigger is widening beyond Polish-speaking devs                                                                                                                                                                                                                                                                               | **STRONG** |

## Narrowing Signals

Decisive scope positions and pressure-test findings that locked the problem boundary:

- **Full 73-exercise bilingual catalog required**: English colleagues must receive the complete 73-exercise catalog with English names and instructions (not a smaller subset). Per L2/L7, writing 73 clear, ergonomic English exercise descriptions is a dedicated creative workstream, not boilerplate.
- **Auto-detect + switcher + link override**: First-time visitors should land in English or Polish based on browser language, be able to toggle PL/EN from the topbar, and support a shareable English link override.
- **Locale-adaptive History for quick-picks**: Standard quick-pick entries in Break History should adapt to the currently selected language (including graceful handling of existing Polish rows), while user-typed free-text inputs and notes stay verbatim.
- **Blind-spot pressure test confirmed clean boundaries**: All 63 SVGs in `public/images/` contain zero Polish text (2 breathing SVGs have short English `in 4s`/`hold 4s`/`out 4s` labels); `break_session.input_value` has no DB CHECK/enum constraints blocking canonical keys; `public.exercise` `UNIQUE (name)` does not block bilingual fields; `localStorage` stores only IDs and timestamps (zero cached Polish text).

## Cross-System Convention

In SSR Astro + React island apps (`output: "server"` on Cloudflare Workers), bilingual support must be resolved server-side (via middleware/request headers/cookie/query) and threaded down into both `.astro` shells and React island props — never left to client-only `localStorage` (L18). Similarly, domain identifiers (quick-pick keys, body-area tags per L14, error codes) belong in canonical language-neutral form at the persistence/API layer, with presentation localized at the view layer.

## Reframed (or Confirmed) Problem Statement

> **The actual problem to plan around is**: PomoStretch needs a full-stack bilingual (PL + EN) slice — not just UI string translation — covering (1) server-resolved locale detection/switching/link-override across Astro SSR and 6 React islands, (2) full English authoring for all 73 DB exercises + 7 fallback exercises, (3) decoupling quick-pick persistence, keyword parsing (`"surprise"` gap), and auth/API error mapping from Polish display strings, and (4) bilingual Playwright/Vitest test alignment so CI (`en-US` Chromium) stays green.

The user's intuition that "this will require a lot of changes and good planning" was **confirmed**, and the framing expanded from "translate UI text" to four coupled vertical concerns. Addressing only UI strings would ship English chrome around Polish exercises, silently break `"Surprise me"`, freeze Polish quick-picks in History, and break 3 of 4 E2E tests in CI.

## Confidence

- **HIGH** — Strong `file:line` evidence across all four dimensions, confirmed by an independent blind-spot check (SVG assets, DB constraints, `localStorage` schemas) and explicit user scope decisions.

## What Changes for `/10x-plan`

Before `/10x-plan`, run `/10x-research i18n-pl-en` to produce a complete file-by-file inventory of all 23 UI/TS files, 73 DB exercises, API error contracts, and E2E assertions. Then `/10x-plan i18n-pl-en` should plan the solution across all four dimensions (including explicit creative effort budget for the 73 exercise translations per L2/L7, canonical quick-pick key handling for new + legacy History rows, and explicit Playwright locale configuration for both PL and EN E2E coverage).

## References

- Source files: `astro.config.mjs:10-27`, `src/middleware.ts:4-26`, `src/layouts/Layout.astro:14-30`, `src/components/Topbar.astro`, `src/components/Welcome.astro`, `src/components/HistoryList.tsx:97-139`, `src/components/hooks/useExerciseSequence.ts:103`, `src/pages/break-input.astro:29-79`, `src/pages/api/break-input.ts:20-74`, `src/lib/break-input-keywords.ts:6-64`, `src/lib/auth-errors.ts:1-12`, `src/lib/exercise-catalog.ts:3-67`, `src/lib/config-status.ts:15-17`
- Migrations & data: `supabase/migrations/20260715120000_create_exercise_table.sql`, `20260715120100_create_break_session_table.sql`, `20260802110000_add_exercise_image_and_seed.sql`, `20260802143000_seed_more_exercises.sql`, `20260910220000_expand_exercise_catalog_x2.sql`, `supabase/exercises-seed.json`
- Tests & CI: `playwright.config.ts:10-19`, `.github/workflows/ci.yml`, `tests/e2e/landing-page.spec.ts`, `tests/e2e/break-input.spec.ts`, `tests/e2e/us-01.spec.ts`, `src/lib/auth-errors.test.ts`, `src/lib/break-input-parser.test.ts`
- Foundation docs: `context/foundation/prd.md:214` (Non-Goal #15), `context/foundation/lessons.md` (L2, L6, L7, L11, L14, L18, L19, L21, L22)
- Investigation subagents: `14e021fc-c893-4709-96ae-fe64a11de81f` (UI/SSR), `5477a9fa-b520-42ec-9eae-735e989cc5d4` (Routing/Links), `2c3a29e2-f5a8-4dad-8cae-a6315ac62e7b` (Data/Domain), `3493024f-f825-4518-90c8-67b1f5e551a8` (Tests/CI), `26ace014-c290-45b2-92c3-659b75824086` (Blind-Spot Pressure Test)
