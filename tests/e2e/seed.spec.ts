// Seed exemplar for PomoStretch E2E tests (modeled on /10x-e2e seed-test-pattern).
// Demonstrates: role-based locators, test independence, wait-for-state (no waitForTimeout), and risk-tied assertions.
import { test, expect } from "@playwright/test";

test.describe("Seed exemplar: Language switcher persistence on landing page", () => {
  test.use({ locale: "en-US" });

  test("toggling PL and EN persists across page reload without leaving stale query params", async ({ page }) => {
    // 1. Open landing page with ?lang=en override and verify initial English render
    await page.goto("/?lang=en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: /Focus on your code/i })).toBeVisible();

    // 2. Toggle to Polish using the role-based language switcher group
    await page.getByRole("group", { name: "Choose language" }).getByRole("button", { name: "PL" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1, name: /Skup się na kodzie/i })).toBeVisible();
    expect(new URL(page.url()).searchParams.has("lang")).toBe(false);

    // 3. Reload and confirm Polish preference persists from cookie
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1, name: /Skup się na kodzie/i })).toBeVisible();

    // 4. Toggle back to English to leave clean state
    await page.getByRole("group", { name: "Wybierz język" }).getByRole("button", { name: "EN" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: /Focus on your code/i })).toBeVisible();
  });
});
