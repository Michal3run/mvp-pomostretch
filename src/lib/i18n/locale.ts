import type { Locale } from "@/types";

export const LOCALE_COOKIE_NAME = "pomostretch.lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return value === "pl" || value === "en";
}

export function parseAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return "en";

  let bestLocale: Locale | null = null;
  let bestQuality = 0;

  for (const part of header.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const [rawTag, ...params] = trimmed.split(";");
    const primarySubtag = rawTag.trim().toLowerCase().split("-")[0];
    if (!isLocale(primarySubtag)) continue;

    let quality = 1;
    for (const param of params) {
      const eqIndex = param.indexOf("=");
      if (eqIndex === -1) continue;
      const key = param.slice(0, eqIndex).trim().toLowerCase();
      if (key === "q") {
        const parsed = Number.parseFloat(param.slice(eqIndex + 1).trim());
        quality = Number.isNaN(parsed) ? 0 : parsed;
        break;
      }
    }

    if (quality <= 0) continue;

    if (quality > bestQuality) {
      bestQuality = quality;
      bestLocale = primarySubtag;
    }
  }

  return bestLocale ?? "en";
}

export interface ResolveLocaleParams {
  queryLang?: string | null;
  cookieLang?: string | null;
  acceptLanguage?: string | null;
}

export interface ResolvedLocale {
  locale: Locale;
  shouldPersistCookie: boolean;
}

export function resolveLocale({ queryLang, cookieLang, acceptLanguage }: ResolveLocaleParams): ResolvedLocale {
  if (isLocale(queryLang)) {
    return { locale: queryLang, shouldPersistCookie: true };
  }

  if (isLocale(cookieLang)) {
    return { locale: cookieLang, shouldPersistCookie: false };
  }

  return {
    locale: parseAcceptLanguage(acceptLanguage),
    shouldPersistCookie: false,
  };
}

export function extractSameOriginPath(referer: string | null | undefined, requestUrl: string): string | null {
  if (!referer) return null;

  try {
    const refererUrl = new URL(referer);
    const reqUrl = new URL(requestUrl);
    if (refererUrl.origin !== reqUrl.origin) {
      return null;
    }
    return `${refererUrl.pathname}${refererUrl.search}`;
  } catch {
    return null;
  }
}

export function sanitizeLocaleRedirect(rawTarget: string | null | undefined): string {
  if (!rawTarget) return "/";
  if (!rawTarget.startsWith("/") || rawTarget.startsWith("//") || /[\r\n\\]/.test(rawTarget)) {
    return "/";
  }

  try {
    const parsed = new URL(rawTarget, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return "/";
    }
    parsed.searchParams.delete("lang");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "/";
  }
}
