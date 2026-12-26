# E2E Testing Rules (PomoStretch)

- Use `getByRole`, `getByLabel`, and `getByText` as primary locators. Fall back to `getByTestId` only when accessibility attributes are ambiguous.
- Never use brittle CSS class selectors, XPath, or deep DOM structure selectors (`div > div:nth-child(...)`) for locating interactive elements.
- Each test must be independently runnable — no shared state between tests, safe in parallel and random order.
- Never use `page.waitForTimeout()`. Wait for specific application states with web-first assertions (`toBeVisible()`, `toHaveAttribute()`, `toHaveURL()`, `waitForURL()`, `waitForResponse()`).
- Assert the observable business outcome tied to a numbered risk in `context/foundation/test-plan.md` (header `// Covers R-NN`), not implementation details or hardcoded seed exercise names (Lesson L23).
- Use unique identifiers (e.g. `Date.now()` timestamp suffix) for test users and records, and clean up created API records in `finally` / `afterEach` where feasible.
- Reuse `tests/e2e/helpers/auth.ts` for L22-hardened browser auth (real browser form + fast-fail `toPass` signin retry + `Origin` header for Astro CSRF `checkOrigin`).
- Pin Polish regression specs explicitly with `test.use({ locale: "pl-PL" })` because CI Chromium defaults to `en-US`.
