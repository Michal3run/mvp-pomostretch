// Covers R-15, R-16
// seed: tests/e2e/seed.spec.ts
import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import { createAuthenticatedApiContext, signUpAndSignIn } from "./helpers/auth";

interface CreatedSessionResponse {
  data: { id: string };
}

test.describe("R-15: Auto-detected English (en-US) full US-01 cycle", () => {
  test.use({ locale: "en-US" });

  test("auto-detected English visitor completes full Pomodoro cycle with English exercises and History", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const suffix = Date.now();
    const testEmail = `i18n_r15_${suffix}@example.com`;
    const testPassword = "TestPassword123!";

    // 1. Open landing page with en-US locale and verify English render
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: /Focus on your code/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Get started free/i })).toBeVisible();

    // 2. Sign up and sign in via English auth forms
    await signUpAndSignIn(page, testEmail, testPassword);

    // 3. Start Pomodoro on /dashboard and trigger early break
    await expect(page.getByRole("heading", { name: "Ready for a session?" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Start new session" }).click();
    await expect(page.getByRole("heading", { name: "Focus time" })).toBeVisible();
    await page.getByRole("button", { name: "End focus and take a break" }).click();

    // 4. Select "Neck" quick-pick on /break-input
    await expect(page.getByRole("heading", { level: 1, name: "Time for a break!" })).toBeVisible();
    await page.getByRole("button", { name: "Neck" }).click();

    // 5. Verify English structural counter (L23) and absence of Polish diacritics/chrome across exercises
    const exerciseCounter = page.getByText(/^Exercise 1 of \d+$/);
    await expect(exerciseCounter).toBeVisible({ timeout: 10_000 });

    const counterText = await exerciseCounter.textContent();
    const totalExercises = Number(counterText?.match(/of (\d+)/)?.[1] ?? 3);

    for (let i = 0; i < totalExercises; i++) {
      await expect(page.getByText(`Exercise ${i + 1} of ${totalExercises}`)).toBeVisible();
      await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();

      const pageText = await page.locator("body").innerText();
      expect(pageText).not.toMatch(/[ąćęłńóśźż]/i);
      expect(pageText).not.toMatch(/\b(Zrobione|Pomiń|Ćwiczenie)\b/i);

      if (i === totalExercises - 1) {
        const saveSessionPromise = page.waitForResponse(
          (res) => res.url().includes("/api/session-history") && res.request().method() === "POST",
        );
        await page.getByRole("button", { name: "Done" }).click();
        const saveRes = await saveSessionPromise;
        expect(saveRes.status()).toBe(201);
      } else {
        await page.getByRole("button", { name: "Done" }).click();
      }
    }

    // 6. Complete sequence and return to dashboard
    await expect(page.getByText("Great job!")).toBeVisible();
    await page.getByRole("button", { name: "Back to work (New Pomodoro)" }).click();
    await expect(page.getByRole("heading", { name: "Focus time" })).toBeVisible();

    // 7. Open /history and verify saved quick-pick renders as "Neck"
    await page.goto("/history");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Break History" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: /Neck/ })).toBeVisible();

    // 8. Verify L3 RLS: unauthenticated anon REST query to exercise_translation is denied
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_KEY;
    if (process.env.CI) {
      expect(supabaseUrl).toBeTruthy();
      expect(supabaseKey).toBeTruthy();
    }
    if (supabaseUrl && supabaseKey) {
      const anonRes = await request.get(`${supabaseUrl}/rest/v1/exercise_translation?select=*`, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });
      expect([401, 403]).toContain(anonRes.status());
    }
  });
});

test.describe("R-16: Language switcher persistence, ?lang=en override & legacy History adaptation", () => {
  test.use({ locale: "pl-PL" });

  test("persists ?lang=en across protected redirect, survives reload, and adapts legacy History rows", async ({
    page,
    context,
    baseURL,
  }) => {
    test.setTimeout(60_000);
    const resolvedBaseURL = baseURL ?? "http://127.0.0.1:4321";
    const suffix = Date.now();
    const testEmail = `i18n_r16_${suffix}@example.com`;
    const testPassword = "TestPassword123!";

    // 1. Logged-out Polish visitor opens /dashboard?lang=en -> redirects to /auth/signin in English
    await page.goto("/dashboard?lang=en");
    await expect(page).toHaveURL(/\/auth\/signin/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();

    // 2. Toggle to PL via LanguageSwitcher on /auth/signin, verify stripped query param & persistence after reload
    await page.getByRole("group", { name: "Choose language" }).getByRole("button", { name: "PL" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1, name: "Logowanie" })).toBeVisible();
    expect(new URL(page.url()).searchParams.has("lang")).toBe(false);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1, name: "Logowanie" })).toBeVisible();

    // 3. Toggle back to EN and authenticate
    await page.getByRole("group", { name: "Wybierz język" }).getByRole("button", { name: "EN" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();

    await signUpAndSignIn(page, testEmail, testPassword);

    // 4. Seed a legacy Polish quick-pick row and a free-text row via API
    const api = await createAuthenticatedApiContext(context, resolvedBaseURL);
    const createdIds: string[] = [];

    try {
      const legacyQuickPickRes = await api.post("/api/session-history", {
        data: {
          input_kind: "quick_pick",
          input_value: "Kark i szyja",
          derived_tags: ["neck"],
          selected_exercise_ids: [crypto.randomUUID()],
          completed_count: 1,
          skipped_count: 0,
          ended_at: new Date().toISOString(),
        },
      });
      expect(legacyQuickPickRes.status()).toBe(201);
      const legacyBody = (await legacyQuickPickRes.json()) as CreatedSessionResponse;
      createdIds.push(legacyBody.data.id);

      const freeTextRes = await api.post("/api/session-history", {
        data: {
          input_kind: "free_text",
          input_value: "bolą mnie plecy",
          derived_tags: ["lower_back"],
          selected_exercise_ids: [crypto.randomUUID()],
          completed_count: 1,
          skipped_count: 0,
          ended_at: new Date().toISOString(),
        },
      });
      expect(freeTextRes.status()).toBe(201);
      const freeTextBody = (await freeTextRes.json()) as CreatedSessionResponse;
      createdIds.push(freeTextBody.data.id);

      // 5. Open /history in EN: legacy Polish quick-pick adapts to "Neck", free-text stays verbatim
      await page.goto("/history");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { level: 1, name: "Break History" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 3, name: /Neck/ })).toBeVisible();
      await expect(page.getByRole("heading", { level: 3, name: /bolą mnie plecy/ })).toBeVisible();

      // 6. Toggle to PL in Topbar: quick-pick adapts back to "Kark i szyja", free-text stays verbatim
      await page.getByRole("group", { name: "Choose language" }).getByRole("button", { name: "PL" }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "pl");
      await expect(page.getByRole("heading", { level: 1, name: "Historia Przerw" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 3, name: /Kark i szyja/ })).toBeVisible();
      await expect(page.getByRole("heading", { level: 3, name: /bolą mnie plecy/ })).toBeVisible();

      // 7. Reload /history and confirm Polish locale persists
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("lang", "pl");
      await expect(page.getByRole("heading", { level: 3, name: /Kark i szyja/ })).toBeVisible();
    } finally {
      for (const id of createdIds) {
        await api.delete(`/api/session-history/${id}`);
      }
      await api.dispose();
    }
  });
});
