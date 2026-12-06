import { describe, expect, it } from "vitest";
import { choose, chosenIn } from "./treeChoice";

/**
 * Le médaillon touché dans chaque arbre de la recherche (ADR 0066) : en revenant dans la
 * rubrique, sa fiche est de nouveau ouverte.
 */
describe("retenir le médaillon touché", () => {
  it("un arbre jamais touché n'a rien de retenu : l'arbre choisit lui-même", () => {
    expect(chosenIn("drills")).toBeNull();
  });

  it("le dernier médaillon touché est retenu, arbre par arbre", () => {
    choose("evolutions", "venom");
    choose("genes", "flagellum");
    choose("evolutions", "shell");
    expect(chosenIn("evolutions")).toBe("shell");
    expect(chosenIn("genes")).toBe("flagellum");
  });
});
