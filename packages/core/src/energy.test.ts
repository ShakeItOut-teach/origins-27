import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { openReward } from "./chests";
import { spentEnergy } from "./energy";
import { evaluateTier } from "./unlock";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  energyAt,
  inFirstHour,
  nearRivals,
  nextEnergyIn,
  oceanDeposits,
  partyOf,
  placeOffer,
  raidOffer,
  serializeState,
  sortieSlots,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const BIRTH = SEASON + 3 * DAY_MS + 5_000_000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const REGEN = BALANCE.energy.regenSeconds * 1000;
const MAX = BALANCE.energy.max;
const COSTS = [
  ...BALANCE.expedition.bands.map((band) => band.energy),
  ...BALANCE.hunt.bands.map((band) => band.energy),
  BALANCE.ocean.deposit.energy,
  BALANCE.rivals.raid.energy,
  BALANCE.predators.energy,
  BALANCE.events.leviathan.energy,
];
const TOP_COST = Math.max(...COSTS);
const WORLD = { worldSeed: 27, slot: 4 };
const PLACES = visiblePlaces(WORLD.worldSeed, WORLD.slot);
const PREYS = visiblePrey(WORLD.worldSeed, WORLD.slot);

const born = (at = BIRTH): PlayerState => createPlayer(7, SEASON, at, WORLD);

function hunter(more: Partial<PlayerState> = {}): PlayerState {
  const base = born();
  return {
    ...base,
    tier: 4,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mapHarvests: 5 },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nursery: 2, plasmid: 1 },
    resources: { sugar: 400 * MICRO, bricks: 300 * MICRO, proteins: 0 },
    troops: partyOf({ hunter: 60 }),
    ...more,
  };
}

function ok(state: PlayerState, order: Order, now = state.now): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

const harvest = (band: number): Order => {
  const place = PLACES.find((entry) => entry.band === band);
  if (place === undefined) throw new Error("lieu attendu");
  return { type: "sendExpedition", place: place.id };
};

describe("l'énergie de la première heure", () => {
  it("une partie neuve naît avec elle, dans chaque saison", () => {
    for (const start of [SEASON, SEASON + 27 * DAY_MS]) {
      const state = createPlayer(1, start, start + 1000, WORLD);
      expect(state.energy).toBe(MAX);
      expect(inFirstHour(state)).toBe(true);
      expect(inFirstHour(advance(state, start + 1000 + HOUR_MS - 1).state)).toBe(true);
      expect(inFirstHour(advance(state, start + 1000 + HOUR_MS).state)).toBe(false);
    }
  });

  it("elle se remplit dès qu'une sortie ne serait plus possible, pas avant", () => {
    for (let energy = TOP_COST; energy <= MAX; energy += 1) {
      for (const cost of COSTS.filter((price) => price <= energy)) {
        const left = energy - cost;
        const spent = spentEnergy(hunter({ energy }), cost);
        expect(spent).toBe(left < TOP_COST ? MAX : left);
      }
    }
  });

  it("récolter et chasser la remplissent ; après l'heure, non", () => {
    const [prey] = PREYS;
    if (prey === undefined) throw new Error("proie attendue");
    const hunt: Order = { type: "sendHunt", prey: prey.id, party: partyOf({ hunter: 5 }) };
    const before = hunter({ energy: TOP_COST });
    const after = hunter({ energy: TOP_COST, energyAt: BIRTH });
    for (const order of [harvest(0), harvest(1), harvest(2), hunt]) {
      expect(ok(before, order).energy).toBe(MAX);
      expect(ok(after, order).energy).toBeLessThan(TOP_COST);
    }
  });

  it("un nouveau palier remplit la jauge sans finir l'heure", () => {
    const state = hunter({ tier: 3, energy: 4 });
    const step = evaluateTier(
      { ...state, counters: { ...state.counters, mapHarvests: 50 }, now: BIRTH + 60_000 },
      BIRTH + 60_000,
    );
    expect(step.state.tier).toBeGreaterThan(3);
    expect(step.state.energy).toBe(MAX);
    expect(step.state.energyAt).toBe(BIRTH + HOUR_MS);
    const late = evaluateTier({ ...step.state, tier: 3, energyAt: BIRTH }, BIRTH + 60_000).state;
    expect(late.energyAt).toBe(BIRTH + 60_000);
  });

  it("une jauge pleine ou au-delà du plein garde l'heure et ce qu'elle a", () => {
    for (const energy of [MAX, MAX + 7]) {
      const later = advance(hunter({ energy }), BIRTH + 30 * 60_000).state;
      expect(later.energy).toBe(energy);
      expect(later.energyAt).toBe(BIRTH + HOUR_MS);
      const over = advance(later, BIRTH + HOUR_MS).state;
      expect(over.energy).toBe(energy);
      expect(over.energyAt).toBe(BIRTH + HOUR_MS);
    }
  });

  it("le cadeau d'énergie s'ajoute, l'heure continue", () => {
    const chest = {
      kind: "quest",
      at: BIRTH,
      level: 0,
      sugar: 0,
      bricks: 0,
      proteins: 0,
      energy: 4,
      boosts: 0,
    } as const;
    const opened = openReward(hunter({ chests: [chest] }), 0, BIRTH, false).state;
    expect(opened.energy).toBe(MAX + 4);
    expect(opened.energyAt).toBe(BIRTH + HOUR_MS);
  });

  it("attaquer un rival ou récolter un gisement la remplit aussi, sans finir l'heure", () => {
    const late = SEASON + 3 * DAY_MS + 5_000_000;
    const state = hunter({ tier: 7, energy: TOP_COST, now: late, firstRaidDone: true });
    const rival = nearRivals(state).find((one) => raidOffer(state, one, late).energy > 0);
    const deposit = oceanDeposits(WORLD.worldSeed, late, SEASON).find(
      (one) => applyOrder(state, { type: "gather", deposit: one.id }, late).ok,
    );
    if (rival === undefined || deposit === undefined) throw new Error("cibles attendues");
    for (const order of [
      { type: "sendRaid", rival: rival.id, party: partyOf({ hunter: 20 }) },
      { type: "gather", deposit: deposit.id },
    ] satisfies Order[]) {
      const sent = ok(state, order);
      expect(sent.energy).toBe(MAX);
      expect(sent.energyAt).toBe(BIRTH + HOUR_MS);
    }
  });

  it("rappeler juste après un remplissage ne donne rien de plus, et l'heure continue", () => {
    const away = ok(hunter({ energy: TOP_COST }), harvest(1));
    const called = ok(away, { type: "cancelExpedition" }, BIRTH + 1000);
    expect(called.energy).toBe(MAX);
    expect(called.energyAt).toBe(BIRTH + HOUR_MS);
    const kept = ok(ok(hunter({ energy: 8 }), harvest(1)), { type: "cancelExpedition" });
    expect(kept.energy).toBe(8);
  });

  it("à la fin de l'heure, elle est pleine une dernière fois, puis un point à la fois", () => {
    const low = hunter({ energy: TOP_COST });
    expect(advance(low, BIRTH + HOUR_MS - 1).state.energy).toBe(TOP_COST);
    const over = advance(low, BIRTH + HOUR_MS).state;
    expect(over.energy).toBe(MAX);
    const spent = ok({ ...over, sorties: [] }, harvest(2));
    const cost = BALANCE.expedition.bands[2]?.energy ?? 0;
    expect(spent.energy).toBe(MAX - cost);
    expect(advance(spent, spent.now + REGEN).state.energy).toBe(MAX - cost + 1);
  });

  it("une fin d'heure à minuit pile donne quand même la dernière énergie pleine", () => {
    const midnight = SEASON + 4 * DAY_MS;
    const low = hunter({ energy: TOP_COST, now: midnight - 1000, energyAt: midnight });
    const over = advance(low, midnight).state;
    expect(over.energy).toBe(MAX);
    expect(inFirstHour(over)).toBe(false);
  });

  it("l'attente du prochain point n'existe pas pendant l'heure", () => {
    expect(nextEnergyIn(hunter({ energy: 5 }))).toBeNull();
    const over = { ...hunter({ energy: 5 }), now: BIRTH + HOUR_MS };
    expect(nextEnergyIn(over)).toBe(REGEN);
  });

  it("relue, elle garde sa fin ; une fin trop lointaine est ramenée à une heure", () => {
    const state = advance(hunter({ energy: 5 }), BIRTH + 600_000).state;
    expect(deserializeState(serializeState(state))).toEqual(state);
    const broken = { ...state, energyAt: state.now + 400 * DAY_MS };
    const read = deserializeState(serializeState(broken));
    expect(read.energyAt).toBe(state.now + HOUR_MS);
    expect(inFirstHour(advance(read, state.now + HOUR_MS).state)).toBe(false);
  });

  it("une partie d'avant la règle, relue, garde son rythme", () => {
    const former = hunter({ energy: 2, energyAt: BIRTH - 60_000 });
    const read = deserializeState(serializeState(former));
    expect(inFirstHour(read)).toBe(false);
    expect(advance(read, BIRTH + REGEN).state.energy).toBe(3);
  });

  it("une énergie trop basse, écrite par une ancienne version, se remplit au premier instant", () => {
    const stuck = hunter({ energy: 0 });
    expect(advance(stuck, BIRTH + 1).state.energy).toBe(MAX);
  });

  it("née dans la dernière heure, la partie se ferme avec la saison", () => {
    const end = SEASON + 27 * DAY_MS;
    const state = advance(born(end - 60_000), end + 10 * DAY_MS).state;
    expect(state.now).toBe(end);
  });

  it("la récolte automatique en profite, et une marche reste promise à son retour", () => {
    const start = ok(hunter({ energy: TOP_COST }), { type: "setAutoHarvest", on: true });
    const away = ok(start, harvest(0));
    const back = away.sorties[0]?.returnsAt ?? 0;
    expect(sortieSlots(away).nextBackAt).toBeNull();
    const later = advance(away, back + 1).state;
    expect(later.sorties).toHaveLength(1);
    expect(later.energy).toBeGreaterThanOrEqual(TOP_COST);
  });

  it("dépense bornée : une longue absence avec la récolte automatique ne tourne pas sans fin", () => {
    const start = ok(hunter(), { type: "setAutoHarvest", on: true });
    const step = advance(ok(start, harvest(0)), BIRTH + HOUR_MS);
    const trips = step.events.filter((event) => event.type === "expeditionReturned").length;
    const shortest = Math.min(...PLACES.map((place) => placeOffer(place).durationMs));
    expect(trips).toBeGreaterThan(0);
    expect(trips).toBeLessThanOrEqual(HOUR_MS / shortest);
    expect(advance(step.state, BIRTH + 20 * DAY_MS).state.energy).toBeLessThanOrEqual(MAX);
  });

  it("jamais trop basse pendant l'heure, quels que soient les ordres ; d'un bond ou par petits pas, c'est pareil", () => {
    const orders: readonly Order[] = [
      ...PLACES.map((place): Order => ({ type: "sendExpedition", place: place.id })),
      ...PREYS.map((prey): Order => ({
        type: "sendHunt",
        prey: prey.id,
        party: partyOf({ hunter: 4 }),
      })),
      { type: "cancelExpedition" },
      { type: "cancelHunt" },
      { type: "setAutoHarvest", on: true },
      { type: "setAutoHarvest", on: false },
    ];
    const move = fc.record({
      order: fc.constantFrom(...orders),
      wait: fc.integer({ min: 1, max: 9 * 60_000 }),
      cut: fc.integer({ min: 1, max: 5 }),
    });
    fc.assert(
      fc.property(fc.array(move, { minLength: 1, maxLength: 25 }), (moves) => {
        let leap = hunter();
        let steps = hunter();
        for (const { order, wait, cut } of moves) {
          const until = Math.min(leap.now + wait, BIRTH + HOUR_MS);
          for (let part = 1; part <= cut; part += 1) {
            const at = Math.floor(steps.now + ((until - steps.now) * part) / cut);
            steps = advance(steps, at).state;
          }
          leap = advance(leap, until).state;
          expect(steps).toEqual(leap);
          if (inFirstHour(leap)) expect(leap.energy).toBeGreaterThanOrEqual(TOP_COST);
          const sent = applyOrder(leap, order, leap.now);
          if (!sent.ok) {
            if (inFirstHour(leap)) expect(sent.error).not.toBe("noEnergy");
            continue;
          }
          leap = sent.state;
          steps = ok(steps, order);
        }
      }),
      { numRuns: 60 },
    );
  });

  it("la règle lit le même instant pour l'avenir et pour maintenant", () => {
    const state = hunter({ energy: 5 });
    expect(energyAt(state, BIRTH + HOUR_MS - 1)).toEqual({
      energy: 5,
      energyAt: BIRTH + HOUR_MS,
    });
  });
});
