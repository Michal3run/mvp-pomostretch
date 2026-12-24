import { describe, it, expect } from "vitest";
import { translations, getTranslations, formatRemainingCharsHint } from "@/lib/i18n";

function collectLeafEntries(obj: unknown, prefix = ""): Record<string, string> {
  const entries: Record<string, string> = {};

  if (typeof obj === "string") {
    entries[prefix] = obj;
    return entries;
  }

  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [key, value] of Object.entries(obj)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      Object.assign(entries, collectLeafEntries(value, nextPrefix));
    }
  }

  return entries;
}

describe("translations", () => {
  it("keeps identical key structure and non-empty strings across pl and en dictionaries", () => {
    const plLeaves = collectLeafEntries(translations.pl);
    const enLeaves = collectLeafEntries(translations.en);

    const plKeys = Object.keys(plLeaves).sort();
    const enKeys = Object.keys(enLeaves).sort();

    expect(plKeys.length).toBeGreaterThan(0);
    expect(enKeys).toEqual(plKeys);

    for (const key of plKeys) {
      expect(plLeaves[key].trim(), `pl.${key} should be non-empty`).not.toBe("");
      expect(enLeaves[key].trim(), `en.${key} should be non-empty`).not.toBe("");
    }
  });

  it("pins required English auth and quick-pick labels and fixes the Polish history subtitle typo", () => {
    const en = getTranslations("en");
    const pl = getTranslations("pl");

    expect(en.auth.fields.emailLabel).toBe("Email");
    expect(en.auth.fields.passwordLabel).toBe("Password");
    expect(en.auth.fields.confirmPasswordLabel).toBe("Confirm password");
    expect(en.auth.signUp.submitButton).toBe("Create account");
    expect(en.auth.signIn.submitButton).toBe("Sign in");

    expect(en.quickPicks).toEqual({
      eyes: "Eyes & vision",
      neck: "Neck",
      lower_back: "Lower back",
      glutes_hips: "Glutes & hips",
      wrists_hands: "Hands & wrists",
      random: "Surprise me",
      general: "General",
    });

    expect(pl.history.subtitle).toContain("odbytymi");
    expect(pl.history.subtitle).not.toContain("odbyłymi");
  });

  it("formats remaining password character hints with proper Polish and English pluralization", () => {
    expect(formatRemainingCharsHint("pl", 1)).toBe("jeszcze 1 znak");
    expect(formatRemainingCharsHint("pl", 2)).toBe("jeszcze 2 znaki");
    expect(formatRemainingCharsHint("pl", 3)).toBe("jeszcze 3 znaki");
    expect(formatRemainingCharsHint("pl", 4)).toBe("jeszcze 4 znaki");
    expect(formatRemainingCharsHint("pl", 5)).toBe("jeszcze 5 znaków");

    expect(formatRemainingCharsHint("en", 1)).toBe("1 more character");
    expect(formatRemainingCharsHint("en", 2)).toBe("2 more characters");
    expect(formatRemainingCharsHint("en", 3)).toBe("3 more characters");
    expect(formatRemainingCharsHint("en", 4)).toBe("4 more characters");
    expect(formatRemainingCharsHint("en", 5)).toBe("5 more characters");
  });
});
