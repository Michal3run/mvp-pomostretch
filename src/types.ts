export type Locale = "pl" | "en";

export type BodyAreaTag =
  "eyes" | "neck" | "shoulders" | "lower_back" | "glutes_hips" | "wrists_hands" | "random" | "general";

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
