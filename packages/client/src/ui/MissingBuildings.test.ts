import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";

afterEach(() => {
  setScience(true);
});

const render = (missing: Parameters<typeof MissingBuildings>[0]["missing"]): string =>
  renderToStaticMarkup(createElement(MissingBuildings, { lang: "fr", missing }));

/** Le texte lu, sans les balises. */
const words = (html: string): string => html.replace(/<[^>]*>/g, "");

describe("le refus qui dit le chemin, avant de toucher (ADR 0104, G-38)", () => {
  it("nomme le bâtiment qui manque, son niveau, et en fait un lien vers sa fiche", () => {
    setScience(false);
    const html = render([{ organelle: "plasmid", level: 1 }]);
    expect(words(html)).toBe("Il vous manque\u00A0: Plasmide 1");
    expect(html).toMatch(
      /<button type="button" class="link-button[^"]*" data-testid="need-plasmid"/,
    );
    // Le pictogramme du bâtiment, gravé : le même que sur la cellule (G-04).
    expect(html).toContain('data-glyph="organelle-plasmid"');
  });

  it("dit une liste de plusieurs bâtiments, chacun son lien", () => {
    setScience(false);
    const html = render([
      { organelle: "wall", level: 8 },
      { organelle: "lysosome", level: 7 },
    ]);
    expect(words(html)).toBe("Il vous manque\u00A0: Paroi 8, Estomac 7");
    expect(html).toContain('data-testid="need-wall"');
    expect(html).toContain('data-testid="need-lysosome"');
  });

  it("plusieurs bâtiments passent sous la phrase, chacun collé à sa virgule (pas de virgule seule)", () => {
    const several = render([
      { organelle: "reticulum", level: 4 },
      { organelle: "lysosome", level: 4 },
    ]);
    expect(several).toContain('class="missing-buildings is-several"');
    expect(several).toMatch(
      /<span class="missing-buildings-item"><button[^>]*need-reticulum.*?<\/button>, <\/span>/,
    );
    expect(several).toMatch(/need-lysosome.*?<\/button><\/span><\/p>$/);
    // Un seul bâtiment reste sur la ligne de la phrase.
    expect(render([{ organelle: "plasmid", level: 1 }])).toContain('class="missing-buildings"');
  });

  it("une longue liste se range en colonnes, sur demande, sans changer la phrase", () => {
    const missing = [
      { organelle: "wall", level: 20 },
      { organelle: "golgi", level: 20 },
      { organelle: "cilia", level: 20 },
    ] as const;
    setScience(false);
    const html = renderToStaticMarkup(
      createElement(MissingBuildings, { lang: "fr", missing, columns: true }),
    );
    expect(html).toContain('class="missing-buildings is-several is-columns"');
    expect(words(html)).toBe("Il vous manque\u00A0: Paroi 20, Emballeur 20, Cils 20");
    expect(render([...missing])).not.toContain("is-columns");
  });

  it("ne montre rien quand rien ne manque", () => {
    expect(render([])).toBe("");
  });
});
