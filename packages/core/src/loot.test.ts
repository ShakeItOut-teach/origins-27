import { BALANCE, TROOP_IDS } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createPlayer, MICRO, partyCarry, partyOf, troopCarry } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };

function player(mutations: PlayerState["mutations"] = []): PlayerState {
  return { ...createPlayer(7, T0, T0, WORLD), tier: 8, mutations };
}

/** Le calcul écrit avant la factorisation, tel que le pillage et le duel le faisaient. */
function oldCarry(
  party: Record<string, number>,
  losses: Record<string, number>,
  bonus: number,
): number {
  let load = 0;
  for (const id of TROOP_IDS)
    load += ((party[id] ?? 0) - (losses[id] ?? 0)) * BALANCE.troops[id].carry;
  return Math.floor((load * BALANCE.rivals.raid.carryPerCell * MICRO * (100 + bonus)) / 100);
}

describe("la charge des cellules filles", () => {
  it("une cellule porte sa charge, fois la charge d'une cellule, en millionièmes", () => {
    const state = player();
    for (const id of TROOP_IDS) {
      expect(troopCarry(state, id)).toBe(
        BALANCE.troops[id].carry * BALANCE.rivals.raid.carryPerCell * MICRO,
      );
    }
  });

  it("les bonus de charge du joueur la grossissent (le Harpon)", () => {
    const harpoon = BALANCE.mutations.harpoon.percent;
    const state = player(["harpoon"]);
    expect(troopCarry(state, "carrier")).toBe(
      Math.floor(
        (BALANCE.troops.carrier.carry *
          BALANCE.rivals.raid.carryPerCell *
          MICRO *
          (100 + harpoon)) /
          100,
      ),
    );
    expect(troopCarry(state, "carrier")).toBeGreaterThan(troopCarry(player(), "carrier"));
  });

  it("seules les survivantes portent : le même résultat que le calcul d'avant", () => {
    const counts = fc.record(
      Object.fromEntries(TROOP_IDS.map((id) => [id, fc.integer({ min: 0, max: 500 })])),
    );
    fc.assert(
      fc.property(counts, counts, fc.boolean(), (sent, lost, harpoon) => {
        const party = partyOf(sent);
        const losses = partyOf(
          Object.fromEntries(TROOP_IDS.map((id) => [id, Math.min(sent[id] ?? 0, lost[id] ?? 0)])),
        );
        const state = player(harpoon ? ["harpoon"] : []);
        const bonus = harpoon ? BALANCE.mutations.harpoon.percent : 0;
        expect(partyCarry(state, party, losses)).toBe(oldCarry(party, losses, bonus));
      }),
    );
  });

  it("sans pertes, un groupe porte la charge de chacune de ses cellules", () => {
    const state = player();
    expect(partyCarry(state, partyOf({ hunter: 3, carrier: 2 }))).toBe(
      3 * troopCarry(state, "hunter") + 2 * troopCarry(state, "carrier"),
    );
    expect(partyCarry(state, partyOf())).toBe(0);
  });
});
