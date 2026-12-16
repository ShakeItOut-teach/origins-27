import { BALANCE, TROOP_IDS } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  capacity,
  createPlayer,
  loadLoot,
  MICRO,
  partyCarry,
  partyOf,
  reserveRoom,
  troopCarry,
} from "./index";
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

// ADR 0124 : un pillage ne rapporte que ce que la réserve peut garder ; les protéines prennent la
// place que le sucre et les briques n'ont pas pu prendre.
describe("le butin tient dans la réserve (ADR 0124)", () => {
  const PROTEIN = BALANCE.rivals.raid.proteinWeight;
  const stock = { sugar: 100 * MICRO, bricks: 50 * MICRO, proteins: 10 * MICRO };

  it("réserve de sucre et de briques pleine : la charge part aux protéines", () => {
    const carry = 200 * MICRO;
    // Sans réserve à respecter : sucre et briques prennent toute la charge.
    expect(loadLoot(carry, stock).proteins).toBe(0);
    // Plus de place pour le sucre ni les briques : tout part aux protéines.
    const full = loadLoot(carry, stock, { sugar: 0, bricks: 0, proteins: 1_000 * MICRO });
    expect(full).toEqual({
      sugar: 0,
      bricks: 0,
      proteins: Math.min(stock.proteins, Math.floor(carry / PROTEIN)),
    });
    expect(full.proteins).toBeGreaterThan(0);
  });

  it("une place à moitié pleine : le sucre prend sa place, les protéines le reste", () => {
    const room = { sugar: 20 * MICRO, bricks: 0, proteins: 1_000 * MICRO };
    const carry = (20 + 5 * PROTEIN) * MICRO;
    expect(loadLoot(carry, stock, room)).toEqual({
      sugar: 20 * MICRO,
      bricks: 0,
      proteins: 5 * MICRO,
    });
  });

  it("jamais plus que la place, que la cible, ni que la charge ; assez de place, rien ne change", () => {
    const amount = fc.integer({ min: 0, max: 10_000 * MICRO });
    const loot = fc.record({ sugar: amount, bricks: amount, proteins: amount });
    fc.assert(
      fc.property(amount, loot, loot, (carry, available, room) => {
        const taken = loadLoot(carry, available, room);
        for (const id of ["sugar", "bricks", "proteins"] as const) {
          expect(taken[id]).toBeGreaterThanOrEqual(0);
          expect(taken[id]).toBeLessThanOrEqual(Math.min(available[id], room[id]));
        }
        expect(taken.sugar + 2 * taken.bricks + PROTEIN * taken.proteins).toBeLessThanOrEqual(
          carry,
        );
        expect(loadLoot(carry, available, available)).toEqual(loadLoot(carry, available));
      }),
    );
  });

  it("la place d'une réserve : sa capacité moins ce qu'elle contient, jamais moins que rien", () => {
    const state = player();
    const room = reserveRoom(state);
    expect(room.sugar).toBe(capacity(state, "sugar") - state.resources.sugar);
    const over = {
      ...state,
      resources: { ...state.resources, sugar: capacity(state, "sugar") * 2 },
    };
    expect(reserveRoom(over).sugar).toBe(0);
  });
});
