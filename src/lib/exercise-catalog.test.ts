import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FALLBACK_EXERCISE_CATALOG, getFallbackExerciseCatalog } from "./exercise-catalog";
import { selectExercises } from "./rule-engine";
import { QUICK_PICK_KEYS } from "./break-input-keywords";
import type { QuickPickKey } from "@/types";

const POLISH_DIACRITICS = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;

function extractSeededExerciseNames(): string[] {
  const migrationsDir = resolve(process.cwd(), "supabase/migrations");

  const m11 = readFileSync(resolve(migrationsDir, "20260802110000_add_exercise_image_and_seed.sql"), "utf8");
  const m14 = readFileSync(resolve(migrationsDir, "20260802143000_seed_more_exercises.sql"), "utf8");
  const m22 = readFileSync(resolve(migrationsDir, "20260910220000_expand_exercise_catalog_x2.sql"), "utf8");

  const names: string[] = [];

  for (const match of m11.matchAll(/VALUES\s*\('([^']+)'/g)) {
    names.push(match[1]);
  }

  for (const match of m14.matchAll(/\(\s*\n\s*'([^']+)',\s*\n\s*'[^']+',\s*\n\s*\d+,/g)) {
    names.push(match[1]);
  }

  for (const match of m22.matchAll(/^\s*\('([^']+)',\s*'[^']+',\s*\d+,/gm)) {
    names.push(match[1]);
  }

  return names;
}

function extractMigrationEnglishTuples(sql: string): {
  plName: string;
  nameEn: string;
  descriptionEn: string;
}[] {
  const tuples: { plName: string; nameEn: string; descriptionEn: string }[] = [];
  const tupleRegex = /\(\s*\n\s*'((?:''|[^'])+)',\s*\n\s*'((?:''|[^'])+)',\s*\n\s*'((?:''|[^'])+)'\s*\n\s*\)/g;

  for (const match of sql.matchAll(tupleRegex)) {
    tuples.push({
      plName: match[1].replaceAll("''", "'"),
      nameEn: match[2].replaceAll("''", "'"),
      descriptionEn: match[3].replaceAll("''", "'"),
    });
  }

  return tuples;
}

describe("getFallbackExerciseCatalog", () => {
  it("keeps FALLBACK_EXERCISE_CATALOG identical to the Polish fallback catalog", () => {
    expect(FALLBACK_EXERCISE_CATALOG).toEqual(getFallbackExerciseCatalog("pl"));
  });

  it("maintains strict ID, duration, body_areas, and image parity between PL and EN", () => {
    const plCatalog = getFallbackExerciseCatalog("pl");
    const enCatalog = getFallbackExerciseCatalog("en");

    expect(plCatalog).toHaveLength(7);
    expect(enCatalog).toHaveLength(7);

    plCatalog.forEach((plItem, index) => {
      const enItem = enCatalog[index];
      expect(enItem.id).toBe(plItem.id);
      expect(enItem.duration_seconds).toBe(plItem.duration_seconds);
      expect(enItem.body_areas).toEqual(plItem.body_areas);
      expect(enItem.image).toBe(plItem.image);

      expect(plItem.name.trim().length).toBeGreaterThan(0);
      expect(plItem.description.trim().length).toBeGreaterThan(20);
      expect(enItem.name.trim().length).toBeGreaterThan(0);
      expect(enItem.description.trim().length).toBeGreaterThan(20);
      expect(enItem.name).not.toBe(plItem.name);
      expect(enItem.description).not.toBe(plItem.description);
      expect(POLISH_DIACRITICS.test(enItem.name)).toBe(false);
      expect(POLISH_DIACRITICS.test(enItem.description)).toBe(false);
    });
  });

  it("satisfies FR-022 selectExercises coverage for every QuickPickKey in both locales", () => {
    const allQuickPickKeys: readonly QuickPickKey[] = [...QUICK_PICK_KEYS, "general"];

    for (const locale of ["pl", "en"] as const) {
      const catalog = getFallbackExerciseCatalog(locale);

      for (const key of allQuickPickKeys) {
        const selected = selectExercises({ tags: [key], catalog });
        expect(selected.length).toBeGreaterThanOrEqual(1);
        expect(selected.length).toBeLessThanOrEqual(3);
      }
    }
  });
});

describe("Phase 3 exercise_translation SQL migration (offline audit)", () => {
  it("maps all 73 surviving Polish exercise names to non-empty English titles and descriptions", () => {
    const expectedPolishNames = extractSeededExerciseNames();
    expect(expectedPolishNames).toHaveLength(73);
    expect(new Set(expectedPolishNames).size).toBe(73);

    const migrationSql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/20261225004200_create_exercise_translation_table.sql"),
      "utf8",
    );

    const tuples = extractMigrationEnglishTuples(migrationSql);
    expect(tuples).toHaveLength(73);

    const tupleByPlName = new Map(tuples.map((t) => [t.plName, t]));
    expect(tupleByPlName.size).toBe(73);

    for (const plName of expectedPolishNames) {
      const entry = tupleByPlName.get(plName);
      expect(entry, `Missing English seed row for "${plName}"`).toBeDefined();
      if (!entry) continue;

      expect(entry.nameEn.trim().length).toBeGreaterThan(3);
      expect(entry.descriptionEn.trim().length).toBeGreaterThanOrEqual(75);
      expect(entry.descriptionEn.trim().length).toBeLessThanOrEqual(240);
      expect(POLISH_DIACRITICS.test(entry.nameEn), `Polish diacritic in EN title "${entry.nameEn}"`).toBe(false);
      expect(POLISH_DIACRITICS.test(entry.descriptionEn), `Polish diacritic in EN description for "${plName}"`).toBe(
        false,
      );
    }

    expect(migrationSql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(migrationSql).toContain("REVOKE ALL ON public.exercise_translation FROM anon");
    expect(migrationSql).toContain("GRANT SELECT ON public.exercise_translation TO authenticated");
    expect(migrationSql).toContain("NOTIFY pgrst, 'reload schema';");
  });
});
