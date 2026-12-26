import { expect, request } from "@playwright/test";
import type { APIRequestContext, BrowserContext, Page } from "@playwright/test";

/**
 * Signs up a fresh user via the real browser form and signs in if not already
 * redirected to /dashboard. Uses fast-fail URL waits inside expect().toPass()
 * per Lesson L22 to tolerate hosted Supabase auth propagation delays.
 */
export async function signUpAndSignIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/auth/signup");
  await expect(page.getByRole("button", { name: /Zarejestruj|Create account/i })).toBeVisible();

  await page.getByLabel(/e-?mail/i).fill(email);
  await page.getByLabel(/^hasło$|^password$/i).fill(password);
  await page.getByLabel(/potwierdź hasło|^confirm password$/i).fill(password);
  await page.getByRole("button", { name: /Zarejestruj|Create account/i }).click();

  await page.waitForURL((url) => url.pathname !== "/auth/signup" || url.searchParams.has("error"), {
    timeout: 15_000,
  });

  if (page.url().includes("error=")) {
    throw new Error(`Signup failed with error URL: ${page.url()}`);
  }

  if (!page.url().includes("/dashboard")) {
    await expect(async () => {
      await page.goto("/auth/signin");
      await expect(page.getByRole("button", { name: /Zaloguj|Sign in/i })).toBeVisible();

      await page.getByLabel(/e-?mail/i).fill(email);
      await page.getByLabel(/^hasło$|^password$/i).fill(password);
      await page.getByRole("button", { name: /Zaloguj|Sign in/i }).click();

      await page.waitForURL((url) => url.pathname === "/dashboard" || url.searchParams.has("error"), {
        timeout: 10_000,
      });

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 1000 });
    }).toPass({
      intervals: [1000, 2000, 3000],
      timeout: 30_000,
    });
  }
}

/**
 * Extracts authenticated cookies from a browser context into a standalone
 * APIRequestContext with a matching Origin header (required by Astro CSRF checkOrigin).
 */
export async function createAuthenticatedApiContext(
  browserCtx: BrowserContext,
  baseURL: string,
): Promise<APIRequestContext> {
  const cookies = await browserCtx.cookies();
  const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

  return request.newContext({
    baseURL,
    extraHTTPHeaders: {
      Cookie: cookieHeader,
      Origin: baseURL,
    },
  });
}
