import { describe, expect, it } from "vitest";
import { guardScreenText } from "./guardText";
import { feedbackRowText, percentText, playedText, valueOrNone } from "./stats-text";
import { translate } from "./text";

describe("les textes du panneau des statistiques viennent de @o27/data (F-07)", () => {
  it("une part en pour cent, ou le signe « pas de valeur » quand il n'y a rien à diviser", () => {
    expect(percentText(1, 4, "fr")).toBe("25 %");
    expect(percentText(1, 4, "en")).toBe("25%");
    expect(percentText(1, 0, "fr")).toBe("–");
  });

  it("une valeur, ou le signe « pas de valeur »", () => {
    expect(valueOrNone("4,2", "fr")).toBe("4,2");
    expect(valueOrNone(null, "en")).toBe("–");
  });

  it("une ligne d'avis : la note en mots, le jour, le palier et la langue", () => {
    const entry = { day: "2026-12-14", seasonDay: 3, tier: 2, rating: 4, text: "", lang: "en" };
    expect(feedbackRowText(entry, "fr")).toBe("4 sur 5 · Jour 3 · palier 2 · en");
    expect(feedbackRowText({ ...entry, rating: null, lang: "" }, "fr")).toBe("Jour 3 · palier 2");
    expect(feedbackRowText({ ...entry, lang: "" }, "en")).toMatch(/^4 .* · Day 3 · tier 2$/);
  });
});

describe("le temps joué un jour", () => {
  it("s'écrit en durée, en heures au-delà d'une heure, ou « rien » s'il est nul", () => {
    expect(playedText(90, "fr")).toBe("1 min 30");
    expect(playedText(2 * 3600, "en")).toBe(`2 ${translate("en", "unit.hours")}`);
    expect(playedText(0, "fr")).toBe(guardScreenText("fr", "stats.noValue"));
  });
});
