import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { closeFirstRow, firstRowShown, reopenFirstRow, useFirstRowOpen } from "./geneWindow";

const T0 = 1_800_000_000_000;

function player(): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...base, tier: 2, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };
}

const onCell = { tab: "cell", rubric: null } as const;
const onGenes = { tab: "cell", rubric: "genes" } as const;

describe("la fenêtre de la première ligne de gènes (ADR 0112, G-17)", () => {
  afterEach(() => {
    reopenFirstRow();
  });

  it("s'ouvre à son palier, la ligne payable", () => {
    expect(firstRowShown(player(), onCell, true, false)).toBe(true);
    expect(firstRowShown(player(), onCell, false, false)).toBe(false);
  });

  it("fermée, elle ne revient pas de la visite", () => {
    expect(firstRowShown(player(), onCell, true, true)).toBe(false);
  });

  it("pas sur la page des gènes, où elle mène", () => {
    expect(firstRowShown(player(), onGenes, true, false)).toBe(false);
  });

  it("la fermer la retire de l'écran", () => {
    function Probe() {
      return useFirstRowOpen(player(), onCell, true) ? "ouverte" : "fermée";
    }
    expect(renderToStaticMarkup(createElement(Probe))).toBe("ouverte");
    closeFirstRow(player().seasonStart);
    expect(renderToStaticMarkup(createElement(Probe))).toBe("fermée");
  });

  it("la fermer vaut pour la saison : la suivante l'annonce de nouveau", () => {
    closeFirstRow(player().seasonStart - 1);
    function Probe() {
      return useFirstRowOpen(player(), onCell, true) ? "ouverte" : "fermée";
    }
    expect(renderToStaticMarkup(createElement(Probe))).toBe("ouverte");
  });
});
