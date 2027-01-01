import { ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { levelView } from "../game/levelButton";
import { gravureUrl } from "../game/slideGravure";
import { pagePlayer as player } from "./buildingPages.fixture";
import { LevelHead } from "./LevelHead";
import { OrganelleGlyph } from "./OrganelleGlyph";

/** La feuille telle qu'elle est écrite : les tests ne chargent pas le CSS. */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./OrganelleGlyph.css", import.meta.url), "utf8");
const closed = disk.readFileSync(new URL("./ClosedSeason.css", import.meta.url), "utf8");

/** La taille donnée au pictogramme par la règle dont le sélecteur est `selector`. */
function sizeOf(selector: string, sheet = css): { width: string; height: string } {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rule = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(sheet)?.[1] ?? "";
  return {
    width: /(?:^|\s)width:\s*([^;]+);/.exec(rule)?.[1] ?? "",
    height: /(?:^|\s)height:\s*([^;]+);/.exec(rule)?.[1] ?? "",
  };
}

describe("le pictogramme gravé d'un organite (G-05)", () => {
  it("ne prend qu'une taille permise : 40, 32, 24 ou 20 px, jamais entre deux", () => {
    const sizes = [...css.matchAll(/(?:^|\s)(?:width|height):\s*(\d+)px;/g)].map((m) => m[1]);
    expect(sizes.length).toBeGreaterThan(0);
    for (const size of sizes) expect(["40", "32", "24", "20"]).toContain(size);
  });

  it("24 px dans une ligne de liste", () => {
    expect(sizeOf(".organelle-glyph")).toEqual({ width: "24px", height: "24px" });
  });

  it("40 px dans le rond de 48 px en tête de fiche : un médaillon (G-05, G-45), pas un repère du haut", () => {
    expect(sizeOf(".sheet-icon .organelle-glyph")).toEqual({ width: "40px", height: "40px" });
  });

  it("40 px dans le médaillon posé sur la cellule", () => {
    expect(sizeOf(".slot.is-still .organelle-glyph", closed)).toEqual({
      width: "40px",
      height: "40px",
    });
  });
});

describe("l'image d'un organite, la même partout (G-04, ADR 0278)", () => {
  it("est sa gravure de la lame, jamais un autre dessin", () => {
    for (const id of ORGANELLE_IDS) {
      const html = renderToStaticMarkup(createElement(OrganelleGlyph, { id }));
      expect(html).toContain(`src="${gravureUrl(id)}"`);
      expect(html).not.toContain("<svg");
    }
  });

  it("est aussi celle de la tête de sa fiche", () => {
    for (const id of ORGANELLE_IDS) {
      const html = renderToStaticMarkup(
        createElement(LevelHead, {
          ...{ state: player(), id, lang: "fr", view: levelView(player(), id) },
          ...{ title: null, help: null, onAct: () => undefined },
        }),
      );
      const icon = /<span class="sheet-icon">(.*?)<\/span><\/span>/.exec(html)?.[1] ?? "";
      expect(icon).toContain(`src="${gravureUrl(id)}"`);
      expect(icon).not.toContain("<svg");
    }
  });

  it("garde sa place tant que l'image charge, ou si elle manque", () => {
    const html = renderToStaticMarkup(createElement(OrganelleGlyph, { id: "wall" }));
    expect(html).toMatch(/<span class="organelle-glyph"[^>]*><img [^>]*><\/span>$/);
    expect(html).toContain('alt=""');
    expect(html).toContain(`width="100%" height="100%"`);
  });
});
