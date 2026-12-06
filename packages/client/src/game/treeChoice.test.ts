import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { choose, chosenIn, useTreeChoice } from "./treeChoice";
import type { TreeName } from "./treeChoice";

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

  it("un panneau rouvert repart sur le médaillon retenu de son arbre", () => {
    const Probe = ({ tree }: { readonly tree: TreeName }) => {
      const [touched] = useTreeChoice(tree);
      return createElement("p", null, touched ?? "rien");
    };
    expect(renderToStaticMarkup(createElement(Probe, { tree: "drills" }))).toContain("rien");
    choose("drills", "fury");
    expect(renderToStaticMarkup(createElement(Probe, { tree: "drills" }))).toContain("fury");
    expect(renderToStaticMarkup(createElement(Probe, { tree: "evolutions" }))).toContain("shell");
  });
});
