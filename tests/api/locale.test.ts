import { describe, it, expect, vi } from "vitest";
import type { APIContext } from "astro";
import { POST, prerender } from "@/pages/api/locale";
import { LOCALE_COOKIE_MAX_AGE, LOCALE_COOKIE_NAME } from "@/lib/i18n";

function createMockContext(formEntries: Record<string, string>, headers?: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(formEntries)) {
    formData.set(key, value);
  }

  const request = new Request("https://pomostretch.example.com/api/locale", {
    method: "POST",
    body: formData,
    headers,
  });

  const setCookie = vi.fn();
  const redirect = vi.fn<(location: string, status?: number) => Response>(
    (location, status = 302) =>
      new Response(null, {
        status,
        headers: { Location: location },
      }),
  );

  const context = {
    request,
    cookies: { set: setCookie },
    redirect,
  } as unknown as APIContext;

  return { context, setCookie, redirect };
}

describe("POST /api/locale", () => {
  it("disables prerendering, sets the locale cookie, strips stale lang params, and returns 303", async () => {
    expect(prerender).toBe(false);

    const { context, setCookie, redirect } = createMockContext({
      locale: "pl",
      redirectTo: "/dashboard?lang=en&tab=focus",
    });

    const response = await POST(context);

    expect(setCookie).toHaveBeenCalledWith(LOCALE_COOKIE_NAME, "pl", {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: import.meta.env.PROD,
    });
    expect(redirect).toHaveBeenCalledWith("/dashboard?tab=focus", 303);
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/dashboard?tab=focus");
  });

  it("falls back to same-origin Referer when redirectTo is omitted and guards against cross-origin Referer", async () => {
    const sameOrigin = createMockContext(
      { locale: "en" },
      { referer: "https://pomostretch.example.com/history?lang=pl&page=2" },
    );
    const sameOriginRes = await POST(sameOrigin.context);
    expect(sameOriginRes.status).toBe(303);
    expect(sameOrigin.redirect).toHaveBeenCalledWith("/history?page=2", 303);

    const crossOrigin = createMockContext({ locale: "en" }, { referer: "https://evil.example.com/phish" });
    const crossOriginRes = await POST(crossOrigin.context);
    expect(crossOriginRes.status).toBe(303);
    expect(crossOrigin.redirect).toHaveBeenCalledWith("/", 303);
  });

  it("returns 400 JSON without setting cookie when locale is invalid", async () => {
    const { context, setCookie } = createMockContext({ locale: "de", redirectTo: "/dashboard" });

    const response = await POST(context);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid locale" });
    expect(setCookie).not.toHaveBeenCalled();
  });
});
