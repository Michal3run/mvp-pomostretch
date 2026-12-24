import { describe, it, expect, vi } from "vitest";
import type { APIContext } from "astro";
import { POST, prerender } from "@/pages/api/break-input";

function createMockContext(formEntries: Record<string, string>, user: { id: string } | null = { id: "user-1" }) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(formEntries)) {
    formData.set(key, value);
  }

  const request = new Request("https://pomostretch.example.com/api/break-input", {
    method: "POST",
    body: formData,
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
    locals: { user },
    cookies: { set: setCookie },
    redirect,
  } as unknown as APIContext;

  return { context, setCookie, redirect };
}

describe("POST /api/break-input", () => {
  it("disables prerendering and returns 401 JSON when unauthenticated", async () => {
    expect(prerender).toBe(false);

    const { context, setCookie } = createMockContext({ quickPick: "neck" }, null);
    const response = await POST(context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("redirects with canonical ?error=empty_input when both inputs are empty", async () => {
    const { context, redirect, setCookie } = createMockContext({ quickPick: "   ", freeText: "  " });
    const response = await POST(context);

    expect(response.status).toBe(302);
    expect(redirect).toHaveBeenCalledWith("/break-input?error=empty_input");
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("canonicalizes both canonical and legacy Polish quick-picks in the break_input cookie", async () => {
    const canonical = createMockContext({ quickPick: "neck" });
    await POST(canonical.context);

    expect(canonical.setCookie).toHaveBeenCalledWith(
      "pomostretch.break_input",
      JSON.stringify({ kind: "quick_pick", value: "neck", tags: ["neck"] }),
      {
        path: "/",
        maxAge: 30 * 60,
        httpOnly: true,
        secure: import.meta.env.PROD,
        sameSite: "lax",
      },
    );
    expect(canonical.redirect).toHaveBeenCalledWith("/exercise-sequence");

    const legacy = createMockContext({ quickPick: "Kark i szyja" });
    await POST(legacy.context);

    expect(legacy.setCookie).toHaveBeenCalledWith(
      "pomostretch.break_input",
      JSON.stringify({ kind: "quick_pick", value: "neck", tags: ["neck"] }),
      expect.objectContaining({ path: "/", maxAge: 30 * 60, httpOnly: true, sameSite: "lax" }),
    );
  });

  it("stores free_text verbatim and parses English keywords into tags", async () => {
    const { context, setCookie, redirect } = createMockContext({ freeText: "stiff upper back" });
    await POST(context);

    expect(setCookie).toHaveBeenCalledWith(
      "pomostretch.break_input",
      JSON.stringify({ kind: "free_text", value: "stiff upper back", tags: ["shoulders"] }),
      expect.objectContaining({ path: "/", maxAge: 30 * 60, httpOnly: true, sameSite: "lax" }),
    );
    expect(redirect).toHaveBeenCalledWith("/exercise-sequence");
  });
});
