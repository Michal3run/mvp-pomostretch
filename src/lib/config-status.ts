import { SUPABASE_URL, SUPABASE_KEY } from "astro:env/server";
import type { Locale } from "@/types";
import { getTranslations } from "@/lib/i18n";

export interface ConfigStatus {
  name: string;
  configured: boolean;
  message: string;
  docsUrl?: string;
  docsLabel?: string;
}

export function buildConfigStatuses(
  locale: Locale,
  isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY),
): ConfigStatus[] {
  const { configStatus } = getTranslations(locale);
  return [
    {
      name: "Supabase",
      configured: isSupabaseConfigured,
      message: configStatus.supabaseMissingMessage,
      docsUrl: "https://github.com/przeprogramowani/10x-astro-starter#supabase-configuration",
      docsLabel: configStatus.supabaseDocsLabel,
    },
  ];
}

export function getMissingConfigs(locale: Locale, isSupabaseConfigured?: boolean): ConfigStatus[] {
  return buildConfigStatuses(locale, isSupabaseConfigured).filter((s) => !s.configured);
}

export const configStatuses: ConfigStatus[] = buildConfigStatuses("pl");

export const missingConfigs: ConfigStatus[] = getMissingConfigs("pl");
