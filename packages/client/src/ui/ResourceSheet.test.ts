import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SheetLead } from "../game/sheetLead";
import { ResourceSheet } from "./ResourceSheet";
import { SheetFrame } from "./SheetFrame";

const state = { ...createPlayer(1, 0, 1000), tier: 4 };
const html = (id: "sugar" | "proteins"): string =>
  renderToStaticMarkup(
    createElement(ResourceSheet, { state, lang: "fr", id, onClose: () => undefined }),
  );

describe("la fiche d'une ressource, touchée dans la barre du haut", () => {
  it("dit ce qu'on a, ce que la réserve garde, ce qui en donne et où en trouver", () => {
    const sugar = html("sugar");
    expect(sugar).toContain('data-testid="resource-stock"');
    expect(sugar).toContain("Votre réserve en garde au plus");
    expect(sugar).toContain('data-testid="resource-makers"');
    expect(sugar).toContain('data-testid="resource-keepers"');
    expect(sugar).not.toContain("Touchez votre cellule");
  });

  it("dit, pour les protéines, la chasse et les gisements (les carcasses)", () => {
    const proteins = html("proteins");
    expect(proteins).toContain("chassez les proies");
    expect(proteins).toContain("gisements");
  });

  it("ne nomme pas les défis ni les ligues, qui ne sont pas encore ouverts au palier 4", () => {
    const sugar = html("sugar");
    expect(sugar).toContain("coffres");
    expect(sugar).not.toContain("ligue");
    expect(sugar).not.toContain("défi");
  });
});

/** Les feuilles de style telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheetCss = disk.readFileSync(new URL("./ResourceSheet.css", import.meta.url), "utf8");
const frameCss = disk.readFileSync(new URL("./SheetFrame.css", import.meta.url), "utf8");

describe("la fiche d'une ressource à sa place (G-16)", () => {
  it("monte du bas au téléphone, et se pose à droite sur un écran large", () => {
    for (const id of ["sugar", "proteins"] as const) {
      expect(html(id)).toMatch(/class="veil veil-bottom sheet-side resource-veil"/);
    }
    const side = frameCss.slice(frameCss.indexOf("@media (min-width: 1100px)"));
    // Une seule colonne, de la largeur du bandeau de droite, poussée au bord droit et en bas.
    expect(side).toMatch(
      /\.sheet-side \{\s*place-content: end;\s*grid-template-columns: var\(--page-side\);\s*\}/,
    );
    const wide = sheetCss.slice(sheetCss.indexOf("@media (min-width: 1100px)"));
    // Un demi-écran au plus : la cellule en petit, au-dessus, reste visible.
    expect(wide).toMatch(/\.resource-veil > \.sheet \{\s*max-height: 50dvh;\s*\}/);
  });
});

describe("une fiche ouverte depuis la carte se pose de côté (G-16)", () => {
  it("avec la tête de la cible (SheetLead), la fiche est « de côté » ; sans, elle monte du bas", () => {
    const frame = createElement(SheetFrame, {
      title: "Proie",
      testId: "prey-sheet",
      closeLabel: "Fermer",
      onClose: () => undefined,
      children: "…",
    });
    expect(renderToStaticMarkup(createElement(SheetLead, { value: "tête" }, frame))).toMatch(
      /class="veil veil-bottom sheet-side"/,
    );
    expect(renderToStaticMarkup(frame)).toMatch(/class="veil veil-bottom"/);
  });
});
