import { describe, it, expect, vi } from "vitest";

vi.mock("astro:env/server", () => ({
  SUPABASE_URL: "",
  SUPABASE_KEY: "",
}));

import { buildConfigStatuses, getMissingConfigs } from "./config-status";

describe("config-status localization", () => {
  it("returns Polish missing config status when Supabase is unconfigured", () => {
    const missing = getMissingConfigs("pl", false);
    expect(missing).toHaveLength(1);
    expect(missing[0].name).toBe("Supabase");
    expect(missing[0].configured).toBe(false);
    expect(missing[0].message).toContain("Supabase nie jest skonfigurowany");
    expect(missing[0].docsLabel).toBe("Zobacz instrukcję konfiguracji");
  });

  it("returns English missing config status when Supabase is unconfigured", () => {
    const statuses = buildConfigStatuses("en", false);
    const missing = getMissingConfigs("en", false);

    expect(statuses).toHaveLength(1);
    expect(missing).toHaveLength(1);
    expect(missing[0].message).toContain("Supabase is not configured");
    expect(missing[0].docsLabel).toBe("View setup instructions");
  });

  it("returns an empty array when Supabase is configured", () => {
    expect(getMissingConfigs("pl", true)).toEqual([]);
    expect(getMissingConfigs("en", true)).toEqual([]);
  });
});
