import {
  DAY_MS,
  advance,
  applyOrder,
  createPlayer,
  partyOf,
  sortieSlots,
  visiblePrey,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  bestDeposit,
  canGather,
  canSendGroup,
  cellsLeft,
  isGathering,
  isOpenTarget,
  nearestDeposit,
} from "./groups";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS;

function player(): PlayerState {
  const born = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const ready = { ...born, tier: 9, energy: BALANCE.energy.max, troops: partyOf({ hunter: 20 }) };
  return advance(ready, NOW).state;
}

function gather(state: PlayerState): { readonly state: PlayerState; readonly deposit: string } {
  const deposit = bestDeposit(state, NOW);
  if (deposit === null) throw new Error("gisement attendu");
  const result = applyOrder(state, { type: "gather", deposit }, NOW);
  if (!result.ok) throw new Error(result.error);
  return { state: result.state, deposit };
}

describe("les robots et les trois sorties (ADR 0161)", () => {
  it("deux récoltes vers deux gisements, puis la dernière place reste à un groupe", () => {
    const first = gather(player());
    expect(isGathering(first.state)).toBe(true);
    expect(isOpenTarget(first.state, first.deposit, NOW)).toBe(false);
    const second = gather(first.state);
    expect(second.deposit).not.toBe(first.deposit);
    expect(canGather(second.state)).toBe(false);
    expect(sortieSlots(second.state).free).toBe(1);
    expect(canSendGroup(second.state)).toBe(true);
  });

  it("le gisement le plus proche déjà en récolte est sauté : la deuxième récolte vise le suivant", () => {
    const state = player();
    const first = nearestDeposit(state, NOW);
    if (first === null) throw new Error("gisement attendu");
    const sent = applyOrder(state, { type: "gather", deposit: first.id }, NOW);
    if (!sent.ok) throw new Error(sent.error);
    const second = nearestDeposit(sent.state, NOW);
    expect(second?.id).not.toBe(first.id);
    const again = { type: "gather", deposit: second?.id ?? "" } as const;
    expect(applyOrder(sent.state, again, NOW).ok).toBe(true);
  });

  it("les cellules qui restent comptent les groupes dehors, sans leurs pertes ni les naissances en cours", () => {
    const state = player();
    const prey = visiblePrey(state.worldSeed, state.slot)[0]?.id ?? "";
    const sent = applyOrder(state, { type: "sendHunt", prey, party: partyOf({ hunter: 5 }) }, NOW);
    if (!sent.ok) throw new Error(sent.error);
    const losses = partyOf({ hunter: 1 });
    const left: PlayerState = {
      ...sent.state,
      troops: partyOf({ hunter: 2 }),
      training: { troop: "hunter", remaining: 9, nextAt: NOW + 60_000 },
      sorties: sent.state.sorties.map((sortie) =>
        sortie.type === "hunt"
          ? { ...sortie, outcome: { won: true, struck: false, losses } }
          : sortie,
      ),
    };
    expect(cellsLeft(left)).toBe(6);
  });

  it("sans énergie ou la réserve pleine, aucun gisement ne vaut le voyage", () => {
    const state = player();
    expect(bestDeposit({ ...state, energy: 0 }, NOW)).toBeNull();
    const full = { sugar: 1e15, bricks: 1e15, proteins: 1e15 };
    expect(bestDeposit({ ...state, resources: full }, NOW)).toBeNull();
  });
});
