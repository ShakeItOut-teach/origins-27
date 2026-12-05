import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Lang } from "../game/text";
import { SpeciesFigures } from "./SpeciesFigures";

/**
 * Les deux figures gravées de la page « Votre espèce » (ADR 0064) : l'ancêtre, puis la lignée,
 * chacune avec sa légende d'atlas. Ce sont des images : elles ne se chargent qu'à l'ouverture
 * de la page, jamais avec le premier chargement du jeu (règle F-15).
 */
const shown = (lang: Lang) => renderToStaticMarkup(createElement(SpeciesFigures, { lang }));
const count = (html: string, part: string) => html.split(part).length - 1;

describe("les figures de « Votre espèce »", () => {
  it("montrent deux figures, l'ancêtre puis la lignée", () => {
    const html = shown("fr");
    expect(count(html, "<figure")).toBe(2);
    expect(html.indexOf("/figures/bacterie.webp")).toBeLessThan(
      html.indexOf("/figures/cellule.webp"),
    );
  });

  it("portent leur légende en français", () => {
    const html = shown("fr");
    expect(html).toContain("Fig. 1. — L’ancêtre : une bactérie, sans noyau.");
    expect(html).toContain("Fig. 2. — Votre lignée : une cellule à noyau.");
  });

  it("portent leur légende en anglais", () => {
    const html = shown("en");
    expect(html).toContain("Fig. 1. — The ancestor: a bacterium, with no nucleus.");
    expect(html).toContain("Fig. 2. — Your lineage: a cell with a nucleus.");
  });

  it("ne se chargent qu'à l'ouverture de la page", () => {
    const html = shown("fr");
    expect(count(html, "<img")).toBe(2);
    expect(count(html, 'loading="lazy"')).toBe(2);
  });

  it("laissent la parole à la légende : l'image n'a pas de texte à elle", () => {
    expect(count(shown("fr"), 'alt=""')).toBe(2);
  });
});
