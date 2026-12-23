import { createPlayer, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SheetWorks } from "./SlideParts";

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...base, tier: 12, ...more };
}

const waiting = (state: PlayerState, id: OrganelleId): string =>
  renderToStaticMarkup(
    createElement(SheetWorks, {
      ...{ state, id, lang: "fr", canUpgrade: true, onOrder: nothing, onGo: nothing },
    }),
  );

const full = (state: PlayerState): PlayerState => ({
  ...state,
  construction: { organelle: "wall", toLevel: 1, endsAt: T0 + 60_000, helped: false },
  buildQueue: Array.from({ length: BALANCE.buildQueue.size }, () => ({
    organelle: "cilia" as const,
    toLevel: 1,
    paid: state.resources,
  })),
});

const atTop = (state: PlayerState, id: OrganelleId): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, [id]: maxLevelOf(state, id) },
});

describe("les refus de la fiche d'un organite", () => {
  it("la file pleine et le plus haut niveau se disent sans attendre le morceau de la fiche", () => {
    for (const id of ["vacuole", "nursery"] as const)
      expect(waiting(full(player()), id)).toContain('data-testid="sheet-queue-full"');
    const top = waiting(atTop(player(), "vacuole"), "vacuole");
    expect(top).toMatch(/data-testid="(?:sheet-maxed|land-rank-go)"/);
    expect(top).not.toContain("sheet-queue-full");
  });

  it("rien quand on peut améliorer, ni pendant le chantier de l'organite au plus haut (F-03)", () => {
    expect(waiting(player(), "vacuole")).toBe("");
    const last = atTop(player(), "vacuole");
    const level = last.organelles.vacuole - 1;
    const building = {
      organelle: "vacuole",
      toLevel: level + 1,
      endsAt: T0 + 60_000,
      helped: false,
    } as const;
    const working = {
      ...last,
      organelles: { ...last.organelles, vacuole: level },
      construction: building,
    };
    expect(waiting(working, "vacuole")).toBe("");
  });
});
