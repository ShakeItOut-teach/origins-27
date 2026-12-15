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

describe("une longue liste en peu de place : les premiers, puis « et n autres » (G-13, G-38)", () => {
  const all = [
    { organelle: "wall", level: 20 },
    { organelle: "lysosome", level: 20 },
    { organelle: "golgi", level: 20 },
    { organelle: "cilia", level: 20 },
  ] as const;

  it("nomme les premiers en liens, et dit combien d'autres manquent", () => {
    setScience(false);
    const html = renderToStaticMarkup(
      createElement(MissingBuildings, { lang: "fr", missing: all, limit: 2 }),
    );
    expect(words(html)).toBe("Il vous manque\u00A0: Paroi 20, Estomac 20 et 2 autres");
    expect(html).toContain('data-testid="need-wall"');
    expect(html).not.toContain('data-testid="need-golgi"');
    // Peu de place : la phrase reste sur la ligne des bâtiments.
    expect(html).toContain('class="missing-buildings"');
    // Sans liste complète où mener, « et 2 autres » reste un texte.
    expect(html).not.toContain('data-testid="missing-more"');
  });

  it("« et n autres » mène à la liste complète quand la page en a une", () => {
    setScience(false);
    const html = renderToStaticMarkup(
      createElement(MissingBuildings, {
        lang: "fr",
        missing: all,
        limit: 3,
        onMore: () => undefined,
      }),
    );
    expect(html).toMatch(
      /<button type="button" class="link-button[^"]*" data-testid="missing-more"/,
    );
    expect(words(html)).toBe(
      "Il vous manque\u00A0: Paroi 20, Estomac 20, Emballeur 20 et un autre",
    );
  });
});
