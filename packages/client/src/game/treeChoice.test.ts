import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TreeName } from "./treeChoice";

/**
 * Le médaillon touché dans chaque arbre de la recherche (ADR 0067) : en revenant dans la
 * rubrique, sa fiche est de nouveau ouverte. La mémoire vit le temps de la visite : chaque test
 * repart d'une visite neuve, et pose lui-même ce qu'il vérifie.
 */
const visit = () => import("./treeChoice");

beforeEach(() => {
  vi.resetModules();
});

describe("retenir le médaillon touché", () => {
  it("un arbre jamais touché n'a rien de retenu : l'arbre choisit lui-même", async () => {
    const { chosenIn } = await visit();
    expect(chosenIn("drills")).toBeNull();
    expect(chosenIn("evolutions")).toBeNull();
    expect(chosenIn("genes")).toBeNull();
  });

  it("le dernier médaillon touché est retenu, arbre par arbre", async () => {
    const { choose, chosenIn } = await visit();
    choose("evolutions", "venom");
    choose("genes", "flagellum");
    choose("evolutions", "shell");
    expect(chosenIn("evolutions")).toBe("shell");
    expect(chosenIn("genes")).toBe("flagellum");
    expect(chosenIn("drills")).toBeNull();
  });

  it("un panneau rouvert repart sur le médaillon retenu de son arbre", async () => {
    const { choose, useTreeChoice } = await visit();
    const Probe = ({ tree }: { readonly tree: TreeName }) => {
      const [touched] = useTreeChoice(tree);
      return createElement("p", null, touched ?? "rien");
    };
    expect(renderToStaticMarkup(createElement(Probe, { tree: "drills" }))).toContain("rien");
    choose("drills", "fury");
    choose("evolutions", "shell");
    expect(renderToStaticMarkup(createElement(Probe, { tree: "drills" }))).toContain("fury");
    expect(renderToStaticMarkup(createElement(Probe, { tree: "evolutions" }))).toContain("shell");
    expect(renderToStaticMarkup(createElement(Probe, { tree: "genes" }))).toContain("rien");
  });
});
