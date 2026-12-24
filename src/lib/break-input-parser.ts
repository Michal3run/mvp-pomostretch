import { BODY_AREA_TAGS, type BodyAreaTag, type Locale, type QuickPickKey } from "@/types";
import { getTranslations } from "@/lib/i18n";
import { BODY_AREA_KEYWORD_MAP, LEGACY_QUICK_PICK_MAP } from "./break-input-keywords";

const UPPER_BACK_TEST_REGEX = /upper[\s-]+back/;
const UPPER_BACK_STRIP_REGEX = /upper[\s-]+back/g;
const RECE_WORD_REGEX = /\brece\b/;

/**
 * Maps Polish and English keywords to database body_areas
 * ('eyes', 'neck', 'shoulders', 'lower_back', 'glutes_hips', 'wrists_hands', 'random', 'general').
 * Falls back to ['general'] if no keywords match (FR-012).
 */
export function parseBreakInputTags(text: string): string[] {
  let textLower = text.toLowerCase();
  const tagSet = new Set<string>();

  if (UPPER_BACK_TEST_REGEX.test(textLower)) {
    tagSet.add("shoulders");
    textLower = textLower.replace(UPPER_BACK_STRIP_REGEX, " ");
  }

  for (const [tag, keywords] of Object.entries(BODY_AREA_KEYWORD_MAP)) {
    const matched = keywords.some((keyword) => {
      if (keyword === "rece") {
        return RECE_WORD_REGEX.test(textLower);
      }
      return textLower.includes(keyword);
    });

    if (matched) {
      tagSet.add(tag);
    }
  }

  return tagSet.size > 0 ? Array.from(tagSet) : ["general"];
}

export function resolveQuickPickKey(value: string): QuickPickKey | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;

  return Object.prototype.hasOwnProperty.call(LEGACY_QUICK_PICK_MAP, normalized)
    ? LEGACY_QUICK_PICK_MAP[normalized]
    : null;
}

export function formatSessionInputValue(
  inputKind: "quick_pick" | "free_text",
  inputValue: string,
  locale: Locale,
): string {
  if (inputKind === "free_text") {
    return inputValue;
  }

  const key = resolveQuickPickKey(inputValue);
  if (!key) {
    return inputValue;
  }

  return getTranslations(locale).quickPicks[key];
}

export function formatBodyAreaTag(tag: string, locale: Locale): string {
  if ((BODY_AREA_TAGS as readonly string[]).includes(tag)) {
    return getTranslations(locale).bodyAreas[tag as BodyAreaTag];
  }
  return tag;
}
