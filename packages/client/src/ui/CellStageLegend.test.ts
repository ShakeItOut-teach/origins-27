import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CellStage } from "./CellStage";
import type * as SlideParts from "./SlideParts";

// La légende de la Cellule arrive à la demande (SlideParts, F-15) : l'essai la sert déjà arrivée,
// pour voir dans le rendu où son « ? » se range.
vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  CellLegend: (await import("./CellLegend")).CellLegend,
}));

const noop = (): void => undefined;
const player = (tier: number): PlayerState => ({ ...createPlayer(7, 0, 1000), tier });

describe("la légende de la Cellule et son « ? » (ADR 0149, G-60)", () => {
  it("son « ? » est dans la ligne de la légende, sous la lame", () => {
    const markup = renderToStaticMarkup(
      createElement(CellStage, {
        state: player(4),
        lang: "fr",
        shown: true,
        onPick: noop,
        onOpen: noop,
        onOrder: () => true,
        children: createElement("section", { className: "lens lens-cell" }),
      }),
    );
    const foot = markup.indexOf('data-testid="cell-foot"');
    const legend = markup.indexOf('data-testid="cell-legend"');
    expect(foot).toBeGreaterThan(-1);
    expect(legend).toBeGreaterThan(foot);
    // Rien d'autre ne s'ouvre entre les deux : le « ? » est un enfant de la ligne.
    const between = markup.slice(foot, legend);
    const opened = (between.match(/<div/g) ?? []).length;
    const closed = (between.match(/<\/div>/g) ?? []).length;
    expect(opened - closed).toBeGreaterThan(0);
    expect(markup.indexOf('data-testid="cell-more"', foot)).toBeGreaterThan(legend);
  });
});
