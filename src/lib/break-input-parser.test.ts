import { describe, it, expect } from "vitest";
import {
  parseBreakInputTags,
  resolveQuickPickKey,
  formatSessionInputValue,
  formatBodyAreaTag,
} from "./break-input-parser";

describe("parseBreakInputTags", () => {
  it("recognizes glutes_hips keywords and colloquial forms", () => {
    expect(parseBreakInputTags("boli mnie dupa")).toContain("glutes_hips");
    expect(parseBreakInputTags("boli mnie w dupie")).toContain("glutes_hips");
    expect(parseBreakInputTags("rozciągnij dupę")).toContain("glutes_hips");
    expect(parseBreakInputTags("ból pośladków od siedzenia")).toContain("glutes_hips");
    expect(parseBreakInputTags("rwa kulszowa")).toContain("glutes_hips");
    expect(parseBreakInputTags("spięty piriformis")).toContain("glutes_hips");
    expect(parseBreakInputTags("ból biodra")).toContain("glutes_hips");
  });

  it("recognizes wrists_hands keywords", () => {
    expect(parseBreakInputTags("ból nadgarstka")).toContain("wrists_hands");
    expect(parseBreakInputTags("drętwieją mi dłonie od myszki")).toContain("wrists_hands");
    expect(parseBreakInputTags("cieśń nadgarstka")).toContain("wrists_hands");
    expect(parseBreakInputTags("bolą mnie rece")).toContain("wrists_hands");
    expect(parseBreakInputTags("forearm and finger stretches")).toContain("wrists_hands");
  });

  it("recognizes lower_back keywords including typos and without diacritics", () => {
    expect(parseBreakInputTags("boli mnie lędźwie")).toContain("lower_back");
    expect(parseBreakInputTags("ból ledzwi")).toContain("lower_back");
    expect(parseBreakInputTags("boli kregoslup")).toContain("lower_back");
    expect(parseBreakInputTags("dół pleców")).toContain("lower_back");
    expect(parseBreakInputTags("lumbar tension")).toContain("lower_back");
  });

  it("recognizes random keywords in Polish and English", () => {
    expect(parseBreakInputTags("Zaskocz mnie")).toContain("random");
    expect(parseBreakInputTags("daj coś losowego")).toContain("random");
    expect(parseBreakInputTags("miks ćwiczeń")).toContain("random");
    expect(parseBreakInputTags("surprise me")).toEqual(["random"]);
    expect(parseBreakInputTags("shuffle anything")).toEqual(["random"]);
  });

  it("recognizes eyes, neck, and shoulders", () => {
    expect(parseBreakInputTags("pieką mnie oczy od ekranu")).toContain("eyes");
    expect(parseBreakInputTags("sztywny kark")).toContain("neck");
    expect(parseBreakInputTags("spięte barki")).toContain("shoulders");
  });

  it("recognizes expanded English desk-pain vocabulary across all body areas", () => {
    expect(parseBreakInputTags("blurry vision from monitor")).toEqual(["eyes"]);
    expect(parseBreakInputTags("cervical headache and tight traps")).toEqual(["neck"]);
    expect(parseBreakInputTags("tight chest and scapula")).toEqual(["shoulders"]);
    expect(parseBreakInputTags("slouch posture hurts my spine")).toEqual(["lower_back"]);
    expect(parseBreakInputTags("sciatic pain near tailbone and hamstring")).toEqual(["glutes_hips"]);
    expect(parseBreakInputTags("carpal tunnel from typing and mouse")).toEqual(["wrists_hands"]);
    expect(parseBreakInputTags("full body reset")).toEqual(["general"]);
  });

  it("routes upper back to shoulders without falsely triggering lower_back", () => {
    expect(parseBreakInputTags("upper back")).toEqual(["shoulders"]);
    expect(parseBreakInputTags("stiff upper-back")).toEqual(["shoulders"]);
    expect(parseBreakInputTags("upper back and lower back")).toEqual(
      expect.arrayContaining(["shoulders", "lower_back"]),
    );
    expect(parseBreakInputTags("upper back and lower back")).toHaveLength(2);
  });

  it("avoids cross-language stem and generic-modifier collisions", () => {
    expect(parseBreakInputTags("neck strain")).toEqual(["neck"]);
    expect(parseBreakInputTags("stiff neck")).toEqual(["neck"]);
    expect(parseBreakInputTags("tired eyes")).toEqual(["eyes"]);
    expect(parseBreakInputTags("eye strain")).toEqual(["eyes"]);
    expect(parseBreakInputTags("leaning forward hurts my neck")).toEqual(["neck"]);
    expect(parseBreakInputTags("my neck hurts recently")).toEqual(["neck"]);
    expect(parseBreakInputTags("neck hurts from sitting in my chair")).toEqual(["neck"]);
  });

  it("falls back to general when no keywords match (FR-012)", () => {
    expect(parseBreakInputTags("abracadabra")).toEqual(["general"]);
    expect(parseBreakInputTags("")).toEqual(["general"]);
  });
});

describe("resolveQuickPickKey", () => {
  it("resolves canonical keys and all 10 legacy Polish quick-pick labels case-insensitively", () => {
    expect(resolveQuickPickKey("eyes")).toBe("eyes");
    expect(resolveQuickPickKey("  NECK  ")).toBe("neck");
    expect(resolveQuickPickKey("lower_back")).toBe("lower_back");
    expect(resolveQuickPickKey("glutes_hips")).toBe("glutes_hips");
    expect(resolveQuickPickKey("wrists_hands")).toBe("wrists_hands");
    expect(resolveQuickPickKey("random")).toBe("random");
    expect(resolveQuickPickKey("general")).toBe("general");

    expect(resolveQuickPickKey("Oczy i wzrok")).toBe("eyes");
    expect(resolveQuickPickKey("Kark i szyja")).toBe("neck");
    expect(resolveQuickPickKey("Lędźwie i plecy")).toBe("lower_back");
    expect(resolveQuickPickKey("Pośladki i biodra")).toBe("glutes_hips");
    expect(resolveQuickPickKey("Dłonie i nadgarstki")).toBe("wrists_hands");
    expect(resolveQuickPickKey("Zaskocz mnie")).toBe("random");
    expect(resolveQuickPickKey("Tylko oczy")).toBe("eyes");
    expect(resolveQuickPickKey("Tylko kark")).toBe("neck");
    expect(resolveQuickPickKey("Ogólne")).toBe("general");
    expect(resolveQuickPickKey("Przerwa")).toBe("general");
  });

  it("returns null for arbitrary free text", () => {
    expect(resolveQuickPickKey("bolą mnie plecy od siedzenia")).toBeNull();
    expect(resolveQuickPickKey("stiff upper back")).toBeNull();
    expect(resolveQuickPickKey("")).toBeNull();
  });
});

describe("History formatting helpers", () => {
  it("localizes canonical and legacy quick_pick values while keeping free_text verbatim", () => {
    expect(formatSessionInputValue("quick_pick", "neck", "en")).toBe("Neck");
    expect(formatSessionInputValue("quick_pick", "neck", "pl")).toBe("Kark i szyja");
    expect(formatSessionInputValue("quick_pick", "Kark i szyja", "en")).toBe("Neck");
    expect(formatSessionInputValue("quick_pick", "Tylko oczy", "en")).toBe("Eyes & vision");
    expect(formatSessionInputValue("quick_pick", "Przerwa", "en")).toBe("General");
    expect(formatSessionInputValue("quick_pick", "Przerwa", "pl")).toBe("Ogólne");
    expect(formatSessionInputValue("quick_pick", "Unknown Legacy", "en")).toBe("Unknown Legacy");

    expect(formatSessionInputValue("free_text", "neck", "pl")).toBe("neck");
    expect(formatSessionInputValue("free_text", "oczy", "en")).toBe("oczy");
    expect(formatSessionInputValue("free_text", "Kark i szyja", "en")).toBe("Kark i szyja");
  });

  it("localizes known body area tags and falls back to raw tag for unknown values", () => {
    expect(formatBodyAreaTag("shoulders", "pl")).toBe("Barki");
    expect(formatBodyAreaTag("shoulders", "en")).toBe("Shoulders");
    expect(formatBodyAreaTag("wrists_hands", "en")).toBe("Hands & wrists");
    expect(formatBodyAreaTag("custom_tag", "en")).toBe("custom_tag");
  });
});
