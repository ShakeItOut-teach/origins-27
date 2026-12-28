import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  firstSortie,
  nearRivals,
  partyOf,
  raidOffer,
  serializeState,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const HOUR = 3_600_000;
const NOW = SEASON + DAY_MS + HOUR;
const WORLD = { worldSeed: 27, slot: 4 };
const PRICE = BALANCE.rivals.raid.energy;

const BORN = { ...createPlayer(7, SEASON, NOW, WORLD), energyAt: NOW, firstHour: null };
const HOME = advance(
  {
    ...BORN,
    tier: 4,
    counters: {
      ...BORN.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    mutations: ["thrift"],
    organelles: { ...BORN.organelles, mitochondrion: 3, vacuole: 5, nursery: 3 },
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: partyOf({ hunter: 30 }),
  },
  NOW,
).state;

const player = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...HOME,
  energy: 0,
  shieldUntil: NOW + 12 * HOUR,
  nextRaidAt: NOW + 40 * HOUR,
  ...more,
});

const targets = nearRivals(HOME);

function target(index: number) {
  const found = targets[index];
  if (found === undefined) throw new Error("rival attendu");
  return found;
}

const raid = (index = 0): Order => ({
  type: "sendRaid",
  rival: target(index).id,
  party: partyOf({ hunter: 5 }),
});

function sent(state: PlayerState, order: Order, now = state.now) {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result;
}

const refusal = (state: PlayerState, order: Order, now = state.now) => {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
};

describe("la première attaque contre un rival est offerte", () => {
  it("elle part sans un point d'énergie, contre n'importe quel rival", () => {
    for (const index of targets.keys()) {
      expect(raidOffer(player(), target(index), NOW).energy).toBe(BALANCE.rivals.raid.firstEnergy);
      const { state } = sent(player(), raid(index));
      expect(state.energy).toBe(0);
      expect(firstSortie(state, "raid")).toMatchObject({ rival: target(index).id, energy: 0 });
    }
  });

  it("la suivante coûte son prix, même partie dans la même seconde", () => {
    const { state } = sent(player(), raid(0));
    expect(state.firstRaidDone).toBe(true);
    expect(raidOffer(state, target(1), NOW).energy).toBe(PRICE);
    expect(refusal(state, raid(1))).toBe("noEnergy");
    expect(sent({ ...state, energy: PRICE }, raid(1)).state.energy).toBe(0);
  });

  it("l'annuler ne la rend pas, et ne donne aucune énergie", () => {
    const { state } = sent(player(), raid(0));
    const called = sent(state, { type: "cancelRaid" }, NOW + 5_000).state;
    expect(called.energy).toBe(0);
    const home = advance(called, NOW + 60_000).state;
    expect(firstSortie(home, "raid")).toBeNull();
    expect(home.firstRaidDone).toBe(true);
    expect(refusal({ ...home, energy: 0, energyAt: home.now }, raid(0))).toBe("noEnergy");
  });

  it("rentrée, relue et des jours plus tard, elle ne revient pas", () => {
    const { state } = sent(player(), raid(0));
    const later = advance(state, NOW + 10 * DAY_MS).state;
    expect(later.firstRaidDone).toBe(true);
    expect(deserializeState(serializeState(later), WORLD).firstRaidDone).toBe(true);
  });

  it("elle ne touche pas au cadeau du tuto, et le prendre d'abord ne la retire pas (ADR 0070)", () => {
    const start = player();
    const { state, events } = sent(start, raid(0));
    expect(events.map(({ type }) => type)).toEqual(["raidSent"]);
    expect(state.resources).toEqual(start.resources);
    expect(state.tutorialRewards).toEqual([]);
    const claim: Order = { type: "claimTutorial", tutorial: "Attack" };
    expect(refusal(state, claim)).toBeNull();
    const gifted = sent(start, claim).state;
    expect(gifted.firstRaidDone).toBe(false);
    expect(sent(gifted, raid(0)).state.energy).toBe(0);
  });

  it("chasser ne la prend pas ; une attaque subie non plus", () => {
    const [prey] = visiblePrey(WORLD.worldSeed, WORLD.slot);
    if (prey === undefined) throw new Error("proie attendue");
    const hunt: Order = { type: "sendHunt", prey: prey.id, party: partyOf({ hunter: 5 }) };
    expect(sent(player({ energy: 10 }), hunt).state.firstRaidDone).toBe(false);
    const calm = player({ shieldUntil: 0, nextRaidAt: NOW + HOUR });
    const attacked = advance(calm, NOW + 12 * HOUR).state;
    expect(attacked.reports.some(({ kind }) => kind === "defense")).toBe(true);
    expect(attacked.firstRaidDone).toBe(false);
  });
});
