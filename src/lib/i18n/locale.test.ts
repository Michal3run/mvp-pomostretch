import { describe, it, expect } from "vitest";
import {
  LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_MAX_AGE,
  isLocale,
  parseAcceptLanguage,
  resolveLocale,
  extractSameOriginPath,
  sanitizeLocaleRedirect,
} from "./locale";

describe("locale utilities", () => {
  it("exports expected cookie constants and validates supported locales", () => {
    expect(LOCALE_COOKIE_NAME).toBe("pomostretch.lang");
    expect(LOCALE_COOKIE_MAX_AGE).toBe(60 * 60 * 24 * 365);

    expect(isLocale("pl")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale("PL")).toBe(false);
    expect(isLocale("")).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(123)).toBe(false);
  });

  it("parses Accept-Language headers using quality weights with English fallback", () => {
    expect(parseAcceptLanguage("pl-PL,pl;q=0.9,en;q=0.8")).toBe("pl");
    expect(parseAcceptLanguage("en-US,en;q=0.9,pl;q=0.5")).toBe("en");
    expect(parseAcceptLanguage("en-US;q=0.5,pl-PL;q=0.9")).toBe("pl");
    expect(parseAcceptLanguage("de-DE,fr;q=0.9,pl;q=0.4")).toBe("pl");
    expect(parseAcceptLanguage("de-DE,fr;q=0.9")).toBe("en");
    expect(parseAcceptLanguage("pl;q=0,en;q=0.5")).toBe("en");
    expect(parseAcceptLanguage(null)).toBe("en");
    expect(parseAcceptLanguage(undefined)).toBe("en");
    expect(parseAcceptLanguage("")).toBe("en");
  });

  it("resolves locale with precedence: query param > cookie > Accept-Language > fallback en", () => {
    expect(
      resolveLocale({
        queryLang: "pl",
        cookieLang: "en",
        acceptLanguage: "en-US,en;q=0.9",
      }),
    ).toEqual({ locale: "pl", shouldPersistCookie: true });

    expect(
      resolveLocale({
        queryLang: "en",
        cookieLang: "pl",
        acceptLanguage: "pl-PL,pl;q=0.9",
      }),
    ).toEqual({ locale: "en", shouldPersistCookie: true });

    expect(
      resolveLocale({
        queryLang: "fr",
        cookieLang: "pl",
        acceptLanguage: "en-US,en;q=0.9",
      }),
    ).toEqual({ locale: "pl", shouldPersistCookie: false });

    expect(
      resolveLocale({
        queryLang: null,
        cookieLang: null,
        acceptLanguage: "pl-PL,pl;q=0.9,en;q=0.8",
      }),
    ).toEqual({ locale: "pl", shouldPersistCookie: false });

    expect(resolveLocale({})).toEqual({ locale: "en", shouldPersistCookie: false });
  });

  it("extracts same-origin path and query from Referer and rejects cross-origin or malformed values", () => {
    const requestUrl = "https://pomostretch.example.com/api/locale";

    expect(extractSameOriginPath("https://pomostretch.example.com/history?foo=1&lang=en", requestUrl)).toBe(
      "/history?foo=1&lang=en",
    );
    expect(extractSameOriginPath("https://evil.example.com/dashboard", requestUrl)).toBeNull();
    expect(extractSameOriginPath("http://pomostretch.example.com/dashboard", requestUrl)).toBeNull();
    expect(extractSameOriginPath("not-a-url", requestUrl)).toBeNull();
    expect(extractSameOriginPath(null, requestUrl)).toBeNull();
    expect(extractSameOriginPath(undefined, requestUrl)).toBeNull();
  });

  it("sanitizes locale redirects against open redirects and strips stale lang params", () => {
    expect(sanitizeLocaleRedirect("/dashboard")).toBe("/dashboard");
    expect(sanitizeLocaleRedirect("/?lang=en&foo=1")).toBe("/?foo=1");
    expect(sanitizeLocaleRedirect("/dashboard?lang=pl")).toBe("/dashboard");
    expect(sanitizeLocaleRedirect("/auth/signin?error=Invalid&lang=en")).toBe("/auth/signin?error=Invalid");

    expect(sanitizeLocaleRedirect("//evil.com")).toBe("/");
    expect(sanitizeLocaleRedirect("https://evil.com/phish")).toBe("/");
    expect(sanitizeLocaleRedirect("/dashboard\r\nSet-Cookie: bad=1")).toBe("/");
    expect(sanitizeLocaleRedirect("/dashboard\nLocation: //evil.com")).toBe("/");
    expect(sanitizeLocaleRedirect("")).toBe("/");
    expect(sanitizeLocaleRedirect(null)).toBe("/");
    expect(sanitizeLocaleRedirect(undefined)).toBe("/");
  });
});
