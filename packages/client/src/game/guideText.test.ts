import { enGuidePage, frGuidePage } from "@o27/data/guide";
import type { GuideTextKey } from "@o27/data/guide";
import { describe, expect, it } from "vitest";
import { guideParts, guideText } from "./guideText";

const KEYS = Object.keys(frGuidePage) as GuideTextKey[];
const LANGS = ["fr", "en"] as const;
const FILL = {
  n: 12,
  d: 27,
  t: { ms: 24_000 },
  a: { troop: "hunter" },
  hero: { hero: "heros-ammonite" },
} as const;

const said = (lang: "fr" | "en", key: GuideTextKey): string =>
  guideParts(guideText(lang, key, FILL))
    .map((part) => part.text)
    .join("");

describe("les phrases du guide (ADR 0279)", () => {
  it("les deux langues disent les mêmes choses, avec les mêmes trous", () => {
    expect(Object.keys(enGuidePage).sort()).toEqual([...KEYS].sort());
    const holes = (text: string) => [...text.matchAll(/\{[^}]+\}/g)].map(([hole]) => hole).sort();
    for (const key of KEYS) {
      expect([key, holes(enGuidePage[key])]).toEqual([key, holes(frGuidePage[key])]);
    }
  });

  it("courtes, sans point d'exclamation, et aucun trou laissé vide", () => {
    for (const lang of LANGS) {
      for (const key of KEYS) {
        const text = said(lang, key);
        expect(text).not.toMatch(/[!{}*]/);
        expect([key, text.length <= 100]).toEqual([key, true]);
      }
    }
  });

  it("le gain se lit en gras", () => {
    const parts = guideParts(guideText("fr", "guide.harvestGain", { n: 240 }));
    expect(parts.filter((part) => part.strong).map((part) => part.text)).toEqual(["240 ATP"]);
  });
});
