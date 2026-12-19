import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SeasonDay } from "./SeasonDay";

const DAY = 86_400_000;

function line(tier: number, lang: "fr" | "en"): string {
  const base = createPlayer(1, 0, 2 * DAY + 1000);
  const html = renderToStaticMarkup(createElement(SeasonDay, { state: { ...base, tier }, lang }));
  const text = /data-testid="season-day"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? "";
  return text.replace(/<[^>]+>/g, "");
}

describe("la première ligne de l'en-tête (ADR 0138)", () => {
  it("« zone · jour N » vient d'une seule clé de texte, en français et en anglais (règle F-07)", () => {
    expect(line(6, "fr")).toBe("Abysses · jour 3");
    expect(line(6, "en")).toBe("Abyss · day 3");
  });

  it("avant l'océan, le jour seul", () => {
    expect(line(1, "fr")).toBe("Jour 3");
  });
});
