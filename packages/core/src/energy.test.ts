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
  energyAt,
  inFirstHour,
  nearRivals,
  nextEnergyIn,
  oceanDeposits,
  partyOf,
  placeOffer,
  raidOffer,
  playerSeen,
  sortieSlots,
  stampPresence,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const BIRTH = SEASON + 3 * DAY_MS + 5_000_000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;
const WITHIN_MS = BALANCE.energy.firstRefillWithinSeconds * 1000;
const MINUTE = 60_000;
const REGEN = BALANCE.energy.regenSeconds * 1000;
const POINT = BALANCE.energy.perPoint;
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
const KEPT = BALANCE.energy.autoKept;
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

const seen = (state: PlayerState, at: number): PlayerState =>
  stampPresence(advance(state, at).state, at);

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

const OVER = { energyAt: BIRTH, firstHour: null };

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
      expect(leftOf(state)).toBe(HOUR_MS);
      expect(state.firstHour?.endsBy).toBe(start + 1000 + WITHIN_MS);
      expect(inFirstHour(advance(state, start + 1000 + PAUSE_MS - 1).state)).toBe(true);
      expect(inFirstHour(advance(state, start + 1000 + PAUSE_MS).state)).toBe(false);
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
    const after = hunter({ energy: TOP_COST, ...OVER });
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
    expect(step.state.energyAt).toBe(BIRTH + PAUSE_MS);
    const late = evaluateTier({ ...step.state, tier: 3, ...OVER }, BIRTH + 60_000).state;
    expect(late.energyAt).toBe(BIRTH + 60_000);
  });

  it("une jauge pleine ou au-delà du plein garde l'heure et ce qu'elle a", () => {
    for (const energy of [MAX, MAX + 7]) {
      const later = advance(hunter({ energy }), BIRTH + PAUSE_MS / 2).state;
      expect(later.energy).toBe(energy);
      expect(later.energyAt).toBe(BIRTH + PAUSE_MS);
      const paused = advance(later, BIRTH + PAUSE_MS).state;
      expect(paused.energy).toBe(energy);
      expect(leftOf(paused)).toBe(HOUR_MS - PAUSE_MS);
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
    expect(opened.energyAt).toBe(BIRTH + PAUSE_MS);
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
      expect(leftOf(sent)).toBe(HOUR_MS);
    }
  });

  it("rappeler juste après un remplissage ne donne rien de plus, et l'heure continue", () => {
    const away = ok(hunter({ energy: TOP_COST }), harvest(1));
    const called = ok(away, { type: "cancelExpedition" }, BIRTH + 1000);
    expect(called.energy).toBe(MAX);
    expect(leftOf(called)).toBe(HOUR_MS - 1000);
    const kept = ok(ok(hunter({ energy: 8 * POINT }), harvest(1)), { type: "cancelExpedition" });
    expect(kept.energy).toBe(8 * POINT);
  });

  it("jouée sans pause, l'heure finie, elle est pleine une dernière fois, puis un demi-point à la fois", () => {
    let low = hunter({ energy: TOP_COST });
    for (let at = BIRTH; at < BIRTH + HOUR_MS; at += PAUSE_MS / 2) low = seen(low, at);
    const last = { ...low, energy: TOP_COST };
    expect(advance(last, BIRTH + HOUR_MS - 1).state.energy).toBe(TOP_COST);
    const over = advance(last, BIRTH + HOUR_MS).state;
    expect(over.energy).toBe(MAX);
    expect(over.firstHour).toBeNull();
    const spent = ok(over, harvest(2));
    const cost = BALANCE.expedition.bands[2]?.energy ?? 0;
    expect(spent.energy).toBe(MAX - cost);
    expect(advance(spent, spent.now + REGEN).state.energy).toBe(MAX - cost + 1);
  });

  it("une fenêtre finie à minuit pile donne quand même l'énergie pleine", () => {
    const midnight = SEASON + 4 * DAY_MS;
    const low = hunter({ energy: TOP_COST, now: midnight - 1000, energyAt: midnight });
    const over = advance(low, midnight).state;
    expect(over.energy).toBe(MAX);
    expect(inFirstHour(over)).toBe(false);
  });

  it("l'attente du prochain point n'existe pas pendant une fenêtre", () => {
    expect(nextEnergyIn(hunter({ energy: 5 }))).toBeNull();
    const over = { ...hunter({ energy: 5 }), now: BIRTH + PAUSE_MS };
    expect(nextEnergyIn(over)).toBe(REGEN);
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

  it("en pause, la récolte automatique garde de quoi partir", () => {
    const start = ok(hunter(), { type: "setAutoHarvest", on: true });
    let away = ok(start, harvest(0));
    let trips = 0;
    let least = MAX;
    while (away.now < BIRTH + WITHIN_MS - MINUTE) {
      const step = advance(away, away.now + MINUTE);
      trips += step.events.filter((event) => event.type === "expeditionReturned").length;
      away = step.state;
      least = Math.min(least, away.energy);
    }
    expect(least).toBe(KEPT);
    expect(trips).toBeGreaterThan(MAX - KEPT);
    expect(trips).toBeLessThanOrEqual(MAX + WITHIN_MS / REGEN);
    expect(away.sorties.length + trips).toBeGreaterThan(0);
  });

  it("l'heure finie, la récolte automatique garde la même réserve", () => {
    const on: Order = { type: "setAutoHarvest", on: true };
    const away = ok(ok(hunter({ energy: MAX, ...OVER }), harvest(0)), on);
    expect(advance(away, BIRTH + POINT * REGEN - 1).state.energy).toBe(KEPT + 1);
    const sent = ok(ok(hunter({ energy: KEPT, ...OVER }), harvest(0)), on);
    expect(advance(sent, BIRTH + POINT * REGEN - 1).state).toMatchObject({
      energy: KEPT - POINT + 1,
      sorties: [],
    });
  });

  it("la place d'une marche automatique n'est promise que si elle peut vraiment repartir", () => {
    const start = ok(hunter(), { type: "setAutoHarvest", on: true });
    const away = ok(start, harvest(2));
    const [trip] = away.sorties;
    if (trip === undefined) throw new Error("sortie attendue");
    const paused = { ...away, now: BIRTH + PAUSE_MS, energyAt: BIRTH + PAUSE_MS };
    for (const [energy, leaves] of [
      [KEPT, false],
      [KEPT + POINT - 1, false],
      [KEPT + POINT, true],
    ] as const) {
      const firstHour = { leftMs: MINUTE, endsBy: trip.returnsAt + 1 };
      const state = { ...paused, energy, firstHour };
      expect(sortieSlots(state).nextBackAt).toBe(leaves ? null : trip.returnsAt);
      expect(advance(state, trip.returnsAt).state.sorties).toHaveLength(leaves ? 1 : 0);
    }
  });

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
    wait: fc.integer({ min: 1, max: 9 * MINUTE }),
    cut: fc.integer({ min: 1, max: 5 }),
  });
  const moves = fc.array(move, { minLength: 1, maxLength: 60 });

  const bySteps = (state: PlayerState, until: number, cut: number): PlayerState => {
    let steps = state;
    for (let part = 1; part <= cut; part += 1) {
      const at = Math.floor(steps.now + ((until - steps.now) * part) / cut);
      steps = advance(steps, at).state;
    }
    return steps;
  };

  const played = (state: PlayerState, order: Order): PlayerState => {
    const sent = applyOrder(state, order, state.now);
    return sent.ok ? sent.state : playerSeen(state);
  };

  it("jamais trop basse tant qu'il reste de l'heure ; d'un bond ou par petits pas, c'est pareil", () => {
    fc.assert(
      fc.property(moves, (list) => {
        let state = hunter();
        let left = HOUR_MS;
        for (const { order, wait, cut } of list) {
          if (left === 0) return;
          const leap = advance(state, state.now + wait).state;
          expect(bySteps(state, state.now + wait, cut)).toEqual(leap);
          left -= Math.min(left, wait, PAUSE_MS);
          expect(leftOf(leap)).toBe(left);
          expect(leap.energy).toBeGreaterThanOrEqual(TOP_COST);
          const sent = applyOrder(leap, order, leap.now);
          if (!sent.ok && left > 0) expect(sent.error).not.toBe("noEnergy");
          state = played(leap, order);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("l'heure finie, la récolte automatique : d'un bond ou par petits pas, c'est pareil", () => {
    fc.assert(
      fc.property(moves, (list) => {
        let state = ok(hunter(OVER), { type: "setAutoHarvest", on: true });
        for (const { order, wait, cut } of list) {
          const until = state.now + 5 * wait;
          const leap = advance(state, until).state;
          expect(bySteps(state, until, cut)).toEqual(leap);
          expect(leap.firstHour).toBeNull();
          state = played(leap, order);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("la règle lit le même instant pour l'avenir et pour maintenant", () => {
    const state = hunter({ energy: 5 });
    for (const wait of [PAUSE_MS - 1, PAUSE_MS, PAUSE_MS + REGEN, WITHIN_MS]) {
      const { energy, energyAt: at } = advance(state, BIRTH + wait).state;
      expect(energyAt(state, BIRTH + wait), String(wait)).toEqual({ energy, energyAt: at });
    }
  });
});

describe("l'heure de jeu réel (ADR 0248)", () => {
  it("trois minutes jouées, deux heures d'absence : il reste cinquante-cinq minutes", () => {
    let state = hunter();
    for (let at = BIRTH; at <= BIRTH + 3 * MINUTE; at += MINUTE) state = seen(state, at);
    expect(leftOf(state)).toBe(57 * MINUTE);
    const back = seen(state, BIRTH + 123 * MINUTE);
    expect(leftOf(back)).toBe(55 * MINUTE);
    expect(inFirstHour(back)).toBe(true);
    expect(ok({ ...back, energy: TOP_COST }, harvest(2)).energy).toBe(MAX);
  });

  it("des signes rapprochés coûtent le temps réel, une absence deux minutes au plus", () => {
    for (const [waits, cost] of [
      [[1, 1, 1, 1], 4],
      [[2, 2], 4],
      [[3], 2],
      [[600], 2],
      [[1, 600, 1], 4],
    ] as const) {
      const last = waits.reduce<PlayerState>(
        (state, wait) => seen(state, state.now + wait * MINUTE),
        hunter(),
      );
      expect(leftOf(last), waits.join()).toBe(HOUR_MS - cost * MINUTE);
    }
  });

  it("deux signes au même instant ne coûtent rien", () => {
    const once = seen(hunter(), BIRTH + MINUTE);
    expect(playerSeen(once)).toEqual(once);
    expect(seen(once, once.now)).toEqual(once);
  });

  it("soixante minutes en tout, même venues en trente fois", () => {
    let state = hunter();
    let active = 0;
    for (let visit = 0; visit < 40; visit += 1) {
      active += Math.max(0, state.energyAt - state.now);
      state = seen(state, state.now + 10 * MINUTE);
    }
    expect(active).toBe(HOUR_MS);
    expect(state.firstHour).toBeNull();
    expect(ok({ ...state, energy: TOP_COST }, harvest(2)).energy).toBeLessThan(TOP_COST);
  });

  it("vingt-quatre heures après la naissance, le reste est perdu", () => {
    const almost = seen(hunter(), BIRTH + WITHIN_MS - MINUTE);
    expect(almost.energyAt).toBe(BIRTH + WITHIN_MS);
    const over = advance(almost, BIRTH + WITHIN_MS).state;
    expect(inFirstHour(playerSeen(over))).toBe(false);
    expect(playerSeen(over).firstHour).toBeNull();
    const late = seen({ ...hunter(), energy: TOP_COST }, BIRTH + 3 * WITHIN_MS);
    expect(late.firstHour).toBeNull();
    expect(late.energy).toBe(MAX);
  });

  it("au retour, l'ordre part même sans visite avant lui", () => {
    const paused = { ...advance(hunter(), BIRTH + 3 * MINUTE).state, energy: 0 };
    const sent = ok(paused, harvest(2), BIRTH + 4 * MINUTE);
    expect(sent.sorties).toHaveLength(1);
    expect(sent.energy).toBe(MAX - (BALANCE.expedition.bands[2]?.energy ?? 0));
  });

  it("le temps qui passe et un ordre refusé par le moteur ne sont pas des signes", () => {
    const state = hunter();
    const later = advance(state, BIRTH + 10 * MINUTE).state;
    expect(leftOf(later)).toBe(HOUR_MS - PAUSE_MS);
    expect(applyOrder(later, { type: "cancelHunt" }, later.now).ok).toBe(false);
    expect(leftOf(advance(later, BIRTH + 20 * MINUTE).state)).toBe(HOUR_MS - PAUSE_MS);
  });
});
