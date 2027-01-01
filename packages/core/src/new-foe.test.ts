import { BALANCE, FIRST_ATTACKABLE_TIER, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  partyOf,
  serializeState,
  reachableRivals,
} from "./index";
import type { GameEvent, PlayerState, Rival } from "./index";
import { firstSortie } from "./sorties";
import { boostsKept } from "./boost";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + HOUR;
const WORLD = { worldSeed: 27, slot: 4 };
const NEW_FOE = BALANCE.rivals.raid.newFoeBoosts;
const BOOST_TIER = BALANCE.boost.tier;

function party(values: Partial<Record<TroopId, number>>): Record<TroopId, number> {
  return { ...partyOf(), ...values };
}

/**
 * Un joueur prêt à piller, bouclier tombé, à ce palier : 7 par défaut, celui où l'accélérateur
 * s'ouvre (`useBoost`).
 */
function player(troops: Partial<Record<TroopId, number>>, tier = BOOST_TIER): PlayerState {
  const base = createPlayer(7, SEASON, T0, WORLD);
  const ready: PlayerState = {
    ...base,
    tier: 4,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3, wall: 2 },
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: party(troops),
  };
  const state = advance(ready, T0).state;
  return {
    ...state,
    tier,
    boostMs: 0,
    startBoostMs: 0,
    shieldUntil: T0,
    nextRaidAt: T0 + 7 * DAY_MS,
  };
}

/** Le rival à ce rang parmi ceux que le joueur peut atteindre (la mer, à partir du palier 6). */
function rival(state: PlayerState, index: number): Rival {
  const found = reachableRivals(state)[index];
  if (found === undefined) throw new Error("rival attendu");
  return found;
}
const strongAgainst = (target: Rival): TroopId =>
  TROOP_IDS.find((id) => STRONG_AGAINST[id] === target.kind) ?? "hunter";

/**
 * Un pillage mené jusqu'au retour, à l'heure `at`, avec toutes les cellules à la maison :
 * l'état d'après et ses événements.
 */
function raidOnce(
  state: PlayerState,
  target: Rival,
  at: number,
): { readonly state: PlayerState; readonly events: readonly GameEvent[] } {
  const sent = applyOrder(state, { type: "sendRaid", rival: target.id, party: state.troops }, at);
  if (!sent.ok) throw new Error(sent.error);
  const raid = firstSortie(sent.state, "raid");
  if (raid === null) throw new Error("pillage attendu");
  return advance(sent.state, raid.returnsAt);
}

/** Le rival à ce rang au palier donné, et une armée qui le bat largement. */
function foe(
  index: number,
  tier = BOOST_TIER,
): { readonly target: Rival; readonly army: Partial<Record<TroopId, number>> } {
  const target = rival(player({}, tier), index);
  return { target, army: { [strongAgainst(target)]: 60 } };
}

describe("un pillage réussi contre un nouvel ennemi (ADR 0080)", () => {
  it("rapporte une accélération la première fois, plus rien contre le même ennemi", () => {
    const { target, army } = foe(0);
    const start = player(army);
    expect(start.beatenRivals).toEqual([]);

    const first = raidOnce(start, target, T0);
    const back = first.events.find((event) => event.type === "raidReturned");
    expect(back?.type === "raidReturned" && back.won).toBe(true);
    expect(back?.type === "raidReturned" && back.boosts).toBe(NEW_FOE);
    expect(first.events).toContainEqual(
      expect.objectContaining({ type: "boostGained", count: NEW_FOE }),
    );
    expect(boostsKept(first.state)).toBe(boostsKept(start) + NEW_FOE);
    expect(first.state.beatenRivals).toEqual([target.id]);

    // Le même ennemi, une fois rouvert : le butin, mais pas d'accélération.
    const later = (first.state.placeReadyAt[target.id] ?? first.state.now) + HOUR;
    const again = raidOnce(advance(first.state, later).state, target, later);
    const second = again.events.find((event) => event.type === "raidReturned");
    expect(second?.type === "raidReturned" && second.won).toBe(true);
    expect(second?.type === "raidReturned" && second.boosts).toBe(0);
    expect(again.events.some((event) => event.type === "boostGained")).toBe(false);
    expect(boostsKept(again.state)).toBe(boostsKept(first.state));
    expect(again.state.beatenRivals).toEqual([target.id]);
  });

  it("un pillage perdu ne rapporte rien et ne compte pas l'ennemi comme battu", () => {
    const { target } = foe(0);
    const lost = raidOnce(player({ hunter: 1 }), target, T0);
    const back = lost.events.find((event) => event.type === "raidReturned");
    expect(back?.type === "raidReturned" && back.won).toBe(false);
    expect(back?.type === "raidReturned" && back.boosts).toBe(0);
    expect(lost.state.beatenRivals).toEqual([]);
    expect(boostsKept(lost.state)).toBe(0);
  });

  it("deux ennemis différents donnent chacun leur accélération, et la liste se relit", () => {
    const [one, two] = [foe(0), foe(1)];
    const first = raidOnce(player({ ...one.army, ...two.army }), one.target, T0);
    const at = first.state.now + HOUR;
    const second = raidOnce(advance(first.state, at).state, two.target, at);
    expect(boostsKept(second.state)).toBe(2 * NEW_FOE);
    expect(second.state.beatenRivals).toEqual([one.target.id, two.target.id].sort());
    const reread = deserializeState(serializeState(second.state));
    expect(reread.beatenRivals).toEqual(second.state.beatenRivals);
  });

  it("avant le palier de l'accélérateur, rien n'est gagné ni noté", () => {
    for (let tier = FIRST_ATTACKABLE_TIER; tier < BOOST_TIER; tier += 1) {
      const { target, army } = foe(0, tier);
      const early = raidOnce(player(army, tier), target, T0);
      const back = early.events.find((event) => event.type === "raidReturned");
      expect(back?.type === "raidReturned" && back.won).toBe(true);
      expect(back?.type === "raidReturned" && back.boosts).toBe(0);
      expect(early.events.some((event) => event.type === "boostGained")).toBe(false);
      expect(boostsKept(early.state)).toBe(0);
      expect(early.state.beatenRivals).toEqual([]);
    }
  });

  it("un ennemi pillé avant le palier rapporte encore son accélération une fois le palier atteint", () => {
    const { target, army } = foe(0, BOOST_TIER - 1);
    const early = raidOnce(player(army, BOOST_TIER - 1), target, T0);
    const later = (early.state.placeReadyAt[target.id] ?? early.state.now) + HOUR;
    const opened = { ...advance(early.state, later).state, tier: BOOST_TIER };
    const now = raidOnce(opened, target, later);
    expect(boostsKept(now.state)).toBe(NEW_FOE);
    expect(now.state.beatenRivals).toEqual([target.id]);
  });
});
