export {
  LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_MAX_AGE,
  isLocale,
  parseAcceptLanguage,
  resolveLocale,
  extractSameOriginPath,
  sanitizeLocaleRedirect,
  type ResolveLocaleParams,
  type ResolvedLocale,
} from "./locale";

export { translations, getTranslations, formatRemainingCharsHint, type Translations } from "./translations";
