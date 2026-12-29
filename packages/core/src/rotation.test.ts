// La rotation des prérequis du Noyau (lot 3, ADR 0104) : pour monter le Noyau au rang r, les
// organites de la ligne r doivent être bâtis au rang r − 1. Le refus dit ce qui manque.
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, MICRO, applyOrder, createPlayer, nucleusNeeds, rotationRow } from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const UP = { type: "upgrade", organelle: "nucleus" } as const;

/** Un joueur riche, au palier demandé, son Noyau au rang donné, ses organites au niveau donné. */
function player(nucleus: number, others: number, tier = 9): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 9 * DAY_MS, { worldSeed: 27, slot: 4 });
  const levels = Object.fromEntries(
    ORGANELLE_IDS.map((id) => [id, BALANCE.organelles[id].tier <= tier ? others : 0]),
  ) as Record<OrganelleId, number>;
  return {
    ...base,
    tier,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: { ...levels, nucleus },
    resources: { sugar: 10 ** 9 * MICRO, bricks: 10 ** 9 * MICRO, proteins: 0 },
    shieldUntil: SEASON + 20 * DAY_MS,
    nextRaidAt: SEASON + 25 * DAY_MS,
  };
}

function raise(state: PlayerState, ids: readonly OrganelleId[], level: number): PlayerState {
  const organelles = { ...state.organelles };
  for (const id of ids) organelles[id] = level;
  return { ...state, organelles };
}

describe("la rotation des prérequis du Noyau (lot 3)", () => {
  it("le rang 9 demande sa ligne au rang 8 : le refus nomme ce qui manque, dans l'ordre de la ligne", () => {
    const state = raise(player(8, 7), ["ribosome", "plasmid"], 8);
    const result = applyOrder(state, UP, state.now);
    expect(result).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [
        { organelle: "mitochondrion", level: 8 },
        { organelle: "nursery", level: 8 },
        { organelle: "wall", level: 8 },
        { organelle: "receptor", level: 8 },
      ],
    });
    expect(nucleusNeeds(state)).toEqual(result.ok ? [] : result.missing);
    const ready = raise(state, rotationRow(9), 8);
    expect(nucleusNeeds(ready)).toEqual([]);
    const sent = applyOrder(ready, UP, ready.now);
    expect(sent.ok && sent.state.construction).toMatchObject({ organelle: "nucleus", toLevel: 9 });
  });

  it("seuls les organites de la ligne comptent : les autres peuvent rester en arrière", () => {
    const state = raise(player(8, 1), rotationRow(9), 8);
    expect(applyOrder(state, UP, state.now).ok).toBe(true);
  });

  it("un organite que le palier n'a pas encore ouvert ne compte pas : la rotation n'est pas une date", () => {
    // Au palier 4, la Paroi et les Récepteurs (palier 5) n'existent pas encore.
    const state = raise(player(8, 0, 4), ["mitochondrion", "ribosome", "nursery", "plasmid"], 8);
    expect(BALANCE.organelles.wall.tier).toBeGreaterThan(4);
    expect(nucleusNeeds(state)).toEqual([]);
    expect(applyOrder(state, UP, state.now).ok).toBe(true);
  });

  it("le niveau bâti compte, pas un chantier en cours ni en file", () => {
    const line = rotationRow(9);
    const state = raise(player(8, 7), line, 8);
    const building: PlayerState = {
      ...state,
      organelles: { ...state.organelles, wall: 7 },
      construction: {
        organelle: "wall",
        toLevel: 8,
        endsAt: state.now + DAY_MS,
        durationMs: DAY_MS,
        helped: false,
      },
    };
    expect(nucleusNeeds(building)).toEqual([{ organelle: "wall", level: 8 }]);
    expect(applyOrder(building, UP, building.now)).toMatchObject({ error: "needsOrganelle" });
  });

  it("le rang suivant se lit sur le Noyau prévu : un Noyau en chantier demande la ligne d'après", () => {
    const state = raise(player(8, 9), rotationRow(9), 8);
    const building: PlayerState = {
      ...state,
      construction: {
        organelle: "nucleus",
        toLevel: 9,
        endsAt: state.now + DAY_MS,
        durationMs: DAY_MS,
        helped: false,
      },
    };
    const needs = nucleusNeeds(building);
    expect(needs.every((need) => need.level === 9)).toBe(true);
    expect(needs.map((need) => need.organelle)).toEqual(
      rotationRow(10).filter((id) => building.organelles[id] < 9),
    );
  });

  it("au-delà du rang 13, les deux lignes tournent ; au plus haut rang de la mer, le refus dit « sortir des eaux »", () => {
    expect(rotationRow(14)).toEqual(rotationRow(20));
    expect(rotationRow(15)).toEqual(rotationRow(17));
    expect(rotationRow(1)).toEqual([]);
    const top = player(BALANCE.higherRanks.maxLevel, 1, 12);
    expect(nucleusNeeds(top)).toEqual([]);
    // ADR 0115, décision 6 : le rang de plus attend la terre ferme.
    expect(applyOrder(top, UP, top.now)).toEqual({ ok: false, error: "needsLand" });
  });

  it("les autres organites ne demandent rien de plus que le Noyau", () => {
    const state = player(10, 3);
    const sent = applyOrder(state, { type: "upgrade", organelle: "wall" }, state.now);
    expect(sent.ok).toBe(true);
  });
});
