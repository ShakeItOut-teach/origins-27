import { MICRO, createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { choose, forget } from "../game/treeChoice";
import { GenesPanel } from "./GenesPanel";

vi.mock("../game/geneShares", () => ({
  useShares: (_: unknown, wanted: boolean) => (wanted ? { thickWall: 38, swiftCilia: 7 } : {}),
}));

const T0 = 1_800_000_000_000;
const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
const state = { ...base, tier: 4, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };

const html = (): string =>
  renderToStaticMarkup(
    createElement(GenesPanel, {
      state,
      lang: "fr",
      families: false,
      community: null,
      title: "Gènes",
      help: { text: "La règle.", gesture: "foldHelpGenes" },
      onOrder: () => undefined,
      onOpenStore: () => undefined,
    }),
  );

describe("la part des espèces dans la rubrique (QV-18)", () => {
  afterEach(() => {
    forget("genes");
  });

  it("le panneau donne au détail la part du gène touché", () => {
    choose("genes", "thickWall");
    expect(html()).toContain("38 % des espèces");
    choose("genes", "swiftCilia");
    expect(html()).toContain("7 % des espèces");
    choose("genes", "digestivePouch");
    expect(html()).not.toContain("gene-share");
  });
});
