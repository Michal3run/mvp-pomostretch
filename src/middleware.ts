import { defineMiddleware } from "astro:middleware";
import { createClient } from "@/lib/supabase";
import { LOCALE_COOKIE_MAX_AGE, LOCALE_COOKIE_NAME, resolveLocale } from "@/lib/i18n";

const PROTECTED_ROUTES = ["/dashboard", "/break-input", "/exercise-sequence", "/history"];

export const onRequest = defineMiddleware(async (context, next) => {
  const { locale, shouldPersistCookie } = resolveLocale({
    queryLang: context.url.searchParams.get("lang"),
    cookieLang: context.cookies.get(LOCALE_COOKIE_NAME)?.value,
    acceptLanguage: context.request.headers.get("accept-language"),
  });

  if (shouldPersistCookie) {
    context.cookies.set(LOCALE_COOKIE_NAME, locale, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: import.meta.env.PROD,
    });
  }

  context.locals.locale = locale;

  const supabase = createClient(context.request.headers, context.cookies);
  context.locals.supabase = supabase;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    context.locals.user = user ?? null;
  } else {
    context.locals.user = null;
  }

  if (PROTECTED_ROUTES.some((route) => context.url.pathname.startsWith(route))) {
    if (!context.locals.user) {
      return context.redirect("/auth/signin");
    }
  }

  return next();
});
