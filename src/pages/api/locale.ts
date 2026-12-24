import type { APIRoute } from "astro";
import { z } from "zod";
import { LOCALE_COOKIE_MAX_AGE, LOCALE_COOKIE_NAME, extractSameOriginPath, sanitizeLocaleRedirect } from "@/lib/i18n";

export const prerender = false;

const localeFormSchema = z.object({
  locale: z.enum(["pl", "en"]),
  redirectTo: z.string().optional(),
});

export const POST: APIRoute = async (context) => {
  const form = await context.request.formData();
  const rawLocale = form.get("locale");
  const rawRedirectTo = form.get("redirectTo");

  const parsed = localeFormSchema.safeParse({
    locale: typeof rawLocale === "string" ? rawLocale : undefined,
    redirectTo: typeof rawRedirectTo === "string" ? rawRedirectTo : undefined,
  });

  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "Invalid locale" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  context.cookies.set(LOCALE_COOKIE_NAME, parsed.data.locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD,
  });

  const refererPath = extractSameOriginPath(context.request.headers.get("referer"), context.request.url);
  const target = sanitizeLocaleRedirect(parsed.data.redirectTo ?? refererPath);

  return context.redirect(target, 303);
};
