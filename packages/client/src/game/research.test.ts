import { createPlayer } from "@o27/core";
import { describe, expect, it } from "vitest";
import { researchHelp, researchParts } from "./research";

describe("l'onglet Évoluer : une rubrique par façon de faire évoluer l'organisme", () => {
  it("avant la première mutation à acheter, l'onglet n'existe pas", () => {
    expect(researchParts(3)).toEqual([]);
  });

  it("palier 4 : les gènes, puisque l'on peut muter", () => {
    expect(researchParts(4)).toEqual(["genes"]);
  });

  it("palier 7 : les évolutions de la cellule passent devant", () => {
    expect(researchParts(7)).toEqual(["cell", "genes"]);
  });

  it("palier 8 : la recherche militaire et le compagnon complètent l'onglet", () => {
    expect(researchParts(8)).toEqual(["cell", "troops", "genes", "companion"]);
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
describe("l'aide repliée des rubriques de l'onglet Évoluer", () => {
  const base = createPlayer(7, 0, 1000);
  const withNucleus = { ...base, organelles: { ...base.organelles, nucleus: 2 } };

  it("les évolutions : la règle du Noyau, une fois le Noyau bâti", () => {
    expect(researchHelp("cell", withNucleus, false)).toBe("research.cell.text");
    // Sans Noyau, ce qui manque est écrit en clair : pas d'aide repliée par-dessus.
    expect(
      researchHelp("cell", { ...base, organelles: { ...base.organelles, nucleus: 0 } }, false),
    ).toBeNull();
  });

  it("les gènes : les familles, une fois leur palier ouvert ; avant, la mutation", () => {
    expect(researchHelp("genes", base, true)).toBe("research.genes.families");
    expect(researchHelp("genes", base, false)).toBe("research.genes.text");
  });

  it("le compagnon : comment il grandit ; la recherche militaire n'a rien à replier", () => {
    expect(researchHelp("companion", base, false)).toBe("companion.text");
    expect(researchHelp("troops", base, false)).toBeNull();
  });
});
