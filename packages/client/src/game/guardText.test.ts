import { FAQ_IDS, TUTORIAL_IDS, en, fr } from "@o27/data";
import { enGuard, frGuard } from "@o27/data/guard";
import type { GuardTextKey } from "@o27/data/guard";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { GestureStatsList } from "../ui/GestureStats";
import { readGestures } from "./gesture-stats";
import { guardScreenText } from "./guardText";
import { setScience, translate } from "./text";

const GUARD_KEYS = Object.keys(frGuard) as readonly GuardTextKey[];
const RAW_KEY = /\b(?:gesture|stats|cheat|tab|rub|tuto|faq|portrait|pigment|hero)\.[A-Za-z]/;

const everyGesture = [
  ...GUARD_KEYS.filter((key) => key.startsWith("gesture.")).map((key) => key.slice(8)),
  ...TUTORIAL_IDS.map((id) => `tutoGo${id}`),
  ...FAQ_IDS.map((id) => `faq${id}`),
  "tabMap",
  "figureHerosLimule",
  "waterNight",
  "outlineCuirass",
];

afterEach(() => {
  setScience(true);
});

describe("les textes des écrans du gardien (ADR 0202)", () => {
  it("chaque texte se lit dans la langue demandée", () => {
    for (const key of GUARD_KEYS) {
      expect(guardScreenText("fr", key), key).toBe(frGuard[key]);
      expect(guardScreenText("en", key), key).toBe(enGuard[key]);
    }
  });

  it("un texte commun garde sa langue et le mode de mots du joueur", () => {
    expect(guardScreenText("fr", "cheat.entry")).toBe(fr["cheat.entry"]);
    expect(guardScreenText("en", "cheat.entry")).toBe(en["cheat.entry"]);
    for (const real of [true, false]) {
      setScience(real);
      expect(guardScreenText("fr", "resource.sugar")).toBe(translate("fr", "resource.sugar"));
      expect(guardScreenText("en", "resource.sugar")).toBe(translate("en", "resource.sugar"));
    }
    expect(guardScreenText("fr", "resource.sugar", true)).not.toBe(fr["resource.sugar"]);
  });

  it.each(["fr", "en"] as const)(
    "%s : la liste des gestes ne montre ni clé brute ni nom qui manque",
    (lang) => {
      const gestures = readGestures(everyGesture.map((geste) => ({ geste, nombre: 1 })));
      if (gestures === null) throw new Error("gestes attendus");
      const html = renderToStaticMarkup(
        createElement(GestureStatsList, { t: (key) => guardScreenText(lang, key), gestures }),
      );
      const shown = html.replaceAll(/<[^>]*>/g, "\n");
      expect(shown).not.toMatch(RAW_KEY);
      expect(html).not.toContain("<span></span>");
      expect(html.match(/<li>/g)?.length).toBeGreaterThan(everyGesture.length / 2);
    },
  );
});
