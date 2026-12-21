import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FactLevel } from "./FactView";
import { SheetLevel } from "./SheetLevel";

describe("le niveau en pilule (G-06)", () => {
  it("l'en-tête d'une fiche et ses légendes portent la même étiquette", () => {
    const head = renderToStaticMarkup(createElement(SheetLevel, { lang: "fr", level: 5 }));
    const legend = renderToStaticMarkup(createElement(FactLevel, { level: 5 }));
    const tag = (html: string): string => /class="([^"]*)"/.exec(html)?.[1] ?? "";
    expect(tag(head)).toBe("fact-level");
    expect(tag(legend)).toBe(tag(head));
    expect(head).toContain('aria-label="Niveau 5"');
  });
});
