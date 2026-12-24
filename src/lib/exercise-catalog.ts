import type { Exercise, Locale } from "@/types";

interface LocalizedFallbackExercise {
  id: string;
  duration_seconds: number;
  body_areas: string[];
  image: string;
  copy: Record<Locale, { name: string; description: string }>;
}

const LOCALIZED_FALLBACK_EXERCISES: readonly LocalizedFallbackExercise[] = [
  {
    id: "neck-1",
    duration_seconds: 60,
    body_areas: ["neck"],
    image: "images/neck-nods.svg",
    copy: {
      pl: {
        name: "Skłony głowy",
        description:
          "Usiądź prosto, ramiona rozluźnione. Powoli opuść brodę do klatki piersiowej, wytrzymaj 2 sekundy, wróć. Powtórz spokojnie 8-10 razy.",
      },
      en: {
        name: "Neck nods",
        description:
          "Sit tall with relaxed shoulders. Slowly lower your chin toward your chest, hold for 2 seconds, and return to neutral. Repeat smoothly 8-10 times.",
      },
    },
  },
  {
    id: "neck-2",
    duration_seconds: 60,
    body_areas: ["neck", "general"],
    image: "images/chin-tuck.svg",
    copy: {
      pl: {
        name: "Cofanie brody",
        description:
          "Usiądź prosto, wzrok przed siebie. Cofnij brodę poziomo do tyłu, jakbyś chciał zrobić sobie podwójny podbródek. Wytrzymaj 5 sekund, rozluźnij.",
      },
      en: {
        name: "Chin tuck",
        description:
          "Sit upright looking straight ahead. Glide your chin straight back to make a gentle double chin without tilting your head. Hold 5 seconds and release.",
      },
    },
  },
  {
    id: "eyes-1",
    duration_seconds: 30,
    body_areas: ["eyes"],
    image: "images/20-20-20-eye-rule.svg",
    copy: {
      pl: {
        name: "Reguła 20-20-20",
        description:
          "Oderwij wzrok od ekranu. Spójrz na coś oddalonego o około 6 metrów (okno, ściana w korytarzu) i utrzymaj wzrok przez 20 sekund. Mrugaj normalnie.",
      },
      en: {
        name: "20-20-20 eye rule",
        description:
          "Look away from your screen and focus on an object about 6 meters (20 feet) away, such as a window or hallway wall, for 20 seconds while blinking naturally.",
      },
    },
  },
  {
    id: "shoulders-1",
    duration_seconds: 45,
    body_areas: ["shoulders"],
    image: "images/shoulder-rolls.svg",
    copy: {
      pl: {
        name: "Krążenia ramion",
        description:
          "Usiądź prosto, ręce luźno wzdłuż ciała. Wykonaj 8 wolnych krążeń ramion do tyłu, potem 8 do przodu. Skup się na pełnym zakresie ruchu.",
      },
      en: {
        name: "Shoulder rolls",
        description:
          "Sit tall with arms resting loosely at your sides. Make 8 slow shoulder rolls backward, then 8 forward, moving smoothly through a full range of motion.",
      },
    },
  },
  {
    id: "general-1",
    duration_seconds: 60,
    body_areas: ["general", "wrists_hands"],
    image: "images/wrist-flexor-stretch.svg",
    copy: {
      pl: {
        name: "Rozciąganie nadgarstków",
        description:
          "Wyciągnij prawą rękę przed siebie, dłonią do góry. Drugą ręką delikatnie ściągnij palce w dół, do siebie. Wytrzymaj 20 sekund, zmień rękę.",
      },
      en: {
        name: "Wrist flexor stretch",
        description:
          "Extend your right arm forward with your palm facing up. Use your other hand to gently pull the fingers downward toward you. Hold for 20 seconds, then switch sides.",
      },
    },
  },
  {
    id: "glutes-1",
    duration_seconds: 60,
    body_areas: ["glutes_hips"],
    image: "images/seated-figure-4-deep.svg",
    copy: {
      pl: {
        name: "Pozycja gołębia na krześle",
        description:
          "Siedząc prosto na brzegu krzesła, połóż prawą kostkę na lewym udzie. Pochyl prosty tułów w przód, poczuj rozciąganie pośladka. Po 30s zmień stronę.",
      },
      en: {
        name: "Seated pigeon pose",
        description:
          "Sit tall near the edge of your chair and place your right ankle on your left thigh. Hinge forward with a flat back to stretch your glute, then switch sides after 30 seconds.",
      },
    },
  },
  {
    id: "back-1",
    duration_seconds: 30,
    body_areas: ["lower_back"],
    image: "images/chair-pushup-decompression.svg",
    copy: {
      pl: {
        name: "Dekompresja na krześle",
        description:
          "Opierając dłonie na podłokietnikach lub krawędzi krzesła, wypchnij się w górę tak, by pośladki zawisły nad siedziskiem. Pozwól kręgosłupowi odpocząć.",
      },
      en: {
        name: "Chair push-up decompression",
        description:
          "Place your hands firmly on your armrests or chair seat edges and press down to lift your hips slightly off the seat, letting your lower spine gently decompress.",
      },
    },
  },
];

export function getFallbackExerciseCatalog(locale: Locale): Exercise[] {
  return LOCALIZED_FALLBACK_EXERCISES.map((item) => ({
    id: item.id,
    name: item.copy[locale].name,
    description: item.copy[locale].description,
    duration_seconds: item.duration_seconds,
    body_areas: [...item.body_areas],
    image: item.image,
  }));
}

export const FALLBACK_EXERCISE_CATALOG: Exercise[] = getFallbackExerciseCatalog("pl");
