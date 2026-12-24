export type Locale = "pl" | "en";

export const BODY_AREA_TAGS = [
  "eyes",
  "neck",
  "shoulders",
  "lower_back",
  "glutes_hips",
  "wrists_hands",
  "random",
  "general",
] as const;

export type BodyAreaTag = (typeof BODY_AREA_TAGS)[number];

export type QuickPickKey = Exclude<BodyAreaTag, "shoulders">;

export interface TimerState {
  startedAt: number;
  durationMs: number;
  extendedMs: number;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  duration_seconds: number;
  body_areas: string[];
  image?: string;
  created_at?: string;
}

export interface BreakInputCookie {
  kind: "quick_pick" | "free_text";
  value: string;
  tags: string[];
}
