import type { Locale } from "@/types";
import { getTranslations } from "@/lib/i18n";

export function translateAuthError(rawError: string | null | undefined, locale: Locale = "pl"): string | null {
  if (!rawError) return null;

  const { serverErrors } = getTranslations(locale).auth;
  const mapping: Record<string, string> = {
    "Invalid login credentials": serverErrors.invalidCredentials,
    "User already registered": serverErrors.userAlreadyRegistered,
    "Email not confirmed": serverErrors.emailNotConfirmed,
    "Password should be at least 6 characters": serverErrors.passwordTooShort,
    "Email and password are required": serverErrors.emailAndPasswordRequired,
    "Supabase is not configured": serverErrors.supabaseNotConfigured,
  };

  return mapping[rawError] ?? serverErrors.generic;
}
