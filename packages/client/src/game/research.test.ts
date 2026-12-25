import { createPlayer } from "@o27/core";
import { GESTURES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gestureLabel } from "./gesture-stats";
import { researchHelp, researchParts } from "./research";

describe("les rubriques d'évolution : une rubrique par façon de faire évoluer l'organisme", () => {
  it("avant le premier choix de gènes, l'onglet n'existe pas", () => {
    expect(researchParts(1)).toEqual([]);
  });

  it("palier 2 : la grille des gènes, avec le premier choix (ADR 0112)", () => {
    expect(researchParts(2)).toEqual(["genes"]);
    expect(researchParts(4)).toEqual(["genes"]);
  });

  it("palier 5 : les niveaux des cellules filles, avant toute date (ADR 0200)", () => {
    expect(researchParts(5)).toEqual(["troops", "genes"]);
    expect(researchParts(6)).toEqual(["troops", "genes"]);
  });

  it("palier 7 : les évolutions de la cellule passent devant", () => {
    expect(researchParts(7)).toEqual(["cell", "troops", "genes"]);
  });

  it("aucune rubrique n'apparaît deux fois, à aucun palier", () => {
    for (let tier = 0; tier <= 12; tier++) {
      const parts = researchParts(tier);
      expect(new Set(parts).size).toBe(parts.length);
    }
  });
});

/**
 * L'aide repliée de chaque rubrique (demande du propriétaire, 13/12/2026 : « l'arbre des
 * recherches est floodé par des phrases en bas ») : la phrase qui explique la règle se lit
 * derrière un « ? », pas sous l'arbre. Ce qui manque pour agir reste écrit, lui.
 */
describe("l'aide repliée des rubriques d'évolution", () => {
  const base = createPlayer(7, 0, 1000);
  // Les évolutions s'expriment au Plasmide (ADR 0104) : un Noyau haut n'y change rien.
  const withPlasmid = { ...base, organelles: { ...base.organelles, nucleus: 0, plasmid: 2 } };

  it("les évolutions : la règle du Plasmide, une fois le Plasmide bâti", () => {
    expect(researchHelp("cell", withPlasmid, false)?.text).toBe("research.cell.text");
    // Sans Plasmide, ce qui manque est écrit en clair : pas d'aide repliée par-dessus.
    expect(
      researchHelp(
        "cell",
        { ...base, organelles: { ...base.organelles, nucleus: 5, plasmid: 0 } },
        false,
      ),
    ).toBeNull();
  });

  it("les gènes : les familles, une fois leur palier ouvert ; avant, la mutation", () => {
    expect(researchHelp("genes", base, true)?.text).toBe("research.genes.families");
    expect(researchHelp("genes", base, false)?.text).toBe("research.genes.text");
  });

  it("la recherche militaire n'a rien à replier", () => {
    expect(researchHelp("troops", base, false)).toBeNull();
  });

  it("chaque aide a son geste à compter : on saura quelle règle reste obscure (C-17)", () => {
    const gestures = [
      researchHelp("cell", withPlasmid, false)?.gesture,
      researchHelp("genes", base, false)?.gesture,
      researchHelp("genes", base, true)?.gesture,
    ];
    expect(gestures).toEqual(["foldHelpCell", "foldHelpGenes", "foldHelpFamilies"]);
    for (const gesture of gestures) {
      // Compté par le jeu, accepté par la base, et rangé parmi les « autres » gestes.
      expect(GESTURES).toContain(gesture);
      expect(gesture).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(gesture).not.toMatch(/^(tab|rub|tuto|know|help|faq)/);
      expect(gestureLabel(gesture ?? "")).toBe(`gesture.${gesture ?? ""}`);
    }
  });
});
