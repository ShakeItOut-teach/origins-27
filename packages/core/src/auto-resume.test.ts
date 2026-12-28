import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { advanceTurn } from "./advance";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  cellDistance,
  createPlayer,
  deserializeState,
  partyOf,
  placeOffer,
  playerCell,
  playerDeposits,
  serializeState,
  sortiesOf,
  stampPresence,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + DAY_MS;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const KEPT = BALANCE.energy.autoKept;
const MAX = BALANCE.energy.max;
const REGEN = BALANCE.energy.regenSeconds * 1000;
const AWAY = BALANCE.expedition.autoAwayHours * HOUR;
const WORLD = { worldSeed: 27, slot: 4 };
const PLACES = visiblePlaces(WORLD.worldSeed, WORLD.slot);
const PREYS = visiblePrey(WORLD.worldSeed, WORLD.slot);
const NEAR = PLACES[0]?.id ?? "";
const TOP_COST = Math.max(
  ...[...BALANCE.expedition.bands, ...BALANCE.hunt.bands].map((band) => band.energy),
  BALANCE.ocean.deposit.energy,
  BALANCE.rivals.raid.energy,
  BALANCE.predators.energy,
  BALANCE.events.leviathan.energy,
);

function gatherer(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, WORLD);
  return stampPresence(
    {
      ...base,
      ...{ tier: 4, autoHarvest: true, firstHour: null, energyAt: NOW, nextRaidAt: null },
      counters: { ...base.counters, harvests: 10, mapHarvests: 5, organellesBuilt: 4 },
      organelles: { ...base.organelles, vacuole: 6, nursery: 2, mitochondrion: 0, ribosome: 0 },
      resources: { sugar: 0, bricks: 0, proteins: 0 },
      troops: partyOf({ hunter: 40 }),
      ...more,
    },
    NOW,
  );
}

function ok(state: PlayerState, order: Order, now = state.now): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

const sent = (state: PlayerState, place = NEAR): PlayerState =>
  ok(state, { type: "sendExpedition", place });

const departures = (state: PlayerState, now: number): readonly number[] =>
  advance(state, now)
    .events.filter((event) => event.type === "expeditionSent")
    .map((event) => event.at);

function waiting(state = gatherer()): PlayerState {
  let current = sent(state);
  while (current.autoNext === null) current = advance(current, current.now + 1000).state;
  return current;
}

const fullAt = (state: PlayerState): number => state.energyAt + (MAX - state.energy) * REGEN;

const nearestDeposit = (state: PlayerState): string => {
  const home = playerCell(state);
  const [deposit] = playerDeposits(state, state.now)
    .filter((entry) => entry.zone === state.zone)
    .sort((one, other) => cellDistance(home, one) - cellDistance(home, other));
  if (deposit === undefined) throw new Error("gisement attendu");
  return deposit.id;
};

describe("la récolte automatique garde de l'énergie et repart seule (ADR 0236)", () => {
  it("la réserve gardée paie toutes les sorties, et laisse de quoi récolter", () => {
    expect(KEPT).toBeGreaterThanOrEqual(TOP_COST);
    expect(KEPT).toBeLessThan(MAX);
  });

  it("jamais elle ne fait descendre l'énergie sous la réserve gardée", () => {
    let state = sent(gatherer());
    for (let minute = 0; minute < 12 * 60; minute += 1) {
      state = advance(state, state.now + MINUTE).state;
      expect(state.energy).toBeGreaterThanOrEqual(KEPT);
    }
  });

  it("arrêtée faute d'énergie, elle repart à l'instant où l'énergie est pleine", () => {
    const state = waiting();
    expect(state.energy).toBe(KEPT);
    expect(state.sorties).toEqual([]);
    const back = fullAt(state);
    expect(departures(state, back - 1)).toEqual([]);
    expect(departures(state, back)).toEqual([back]);
    const after = advance(state, back).state;
    expect(after.autoNext).toBeNull();
    expect(sortiesOf(after, "expedition")).toMatchObject([{ auto: true }]);
  });

  it("dans l'océan aussi, quand l'énergie est pleine", () => {
    const start = gatherer({ tier: 6 });
    let state = ok(start, { type: "gather", deposit: nearestDeposit(start) });
    while (state.autoNext === null) state = advance(state, state.now + 1000).state;
    const back = fullAt(state);
    expect(departures(state, back - 1)).toEqual([]);
    expect(departures(state, back)).toEqual([back]);
  });

  it("arrêtée par une réserve pleine, l'énergie pleine, elle repart dès que le joueur dépense", () => {
    const heap = 1_000_000 * MICRO;
    const full = gatherer({ resources: { sugar: heap, bricks: heap, proteins: heap } });
    const state = advance(waiting(full), NOW + 6 * HOUR).state;
    expect(state).toMatchObject({ energy: MAX, sorties: [] });
    const poor = { ...state, resources: { ...state.resources, sugar: 60 * MICRO } };
    const spent = applyOrder(poor, { type: "trainTroop", troop: "hunter", count: 1 }, poor.now);
    if (!spent.ok) throw new Error(spent.error);
    expect(sortiesOf(spent.state, "expedition")).toMatchObject([{ auto: true }]);
    expect(spent.events.filter((event) => event.type === "expeditionSent")).toHaveLength(1);
  });

  it("le joueur récolte dès qu'il a l'énergie, et la suite s'enchaîne jusqu'à la réserve gardée", () => {
    const state = waiting();
    const later = advance(state, state.energyAt + 2 * REGEN).state;
    expect(later.energy).toBe(KEPT + 2);
    expect(later.sorties).toEqual([]);
    const gone = sent(later);
    const [trip] = sortiesOf(gone, "expedition");
    const next = advance(gone, trip?.returnsAt ?? 0).state;
    expect(next.autoNext).toBeNull();
    expect(sortiesOf(next, "expedition")).toMatchObject([{ auto: true }]);
  });

  it("allumée pendant une récolte, elle s'enchaîne au retour sans attendre l'énergie pleine", () => {
    const off = sent(gatherer({ autoHarvest: false, energy: KEPT + 2 }));
    const on = ok(off, { type: "setAutoHarvest", on: true });
    const [trip] = sortiesOf(on, "expedition");
    const back = trip?.returnsAt ?? 0;
    expect(departures(on, back)).toEqual([back]);
  });

  it("éteinte, rappelée ou prise à la main, elle n'attend plus rien", () => {
    const state = waiting();
    const off = ok(state, { type: "setAutoHarvest", on: false });
    expect(off.autoNext).toBeNull();
    expect(departures(off, state.now + 6 * HOUR)).toEqual([]);
    const out = sent(gatherer());
    const recalled = ok(out, { type: "cancelExpedition" }, NOW + 5000);
    expect(departures(recalled, NOW + 6 * HOUR)).toEqual([]);
  });

  it("pendant un déplacement, elle attend l'arrivée", () => {
    const state = waiting();
    const arrivesAt = fullAt(state) + 1234;
    const { x, y } = playerCell(state);
    const moving = { ...state, move: { x, y: y + 1, startsAt: state.now, arrivesAt } };
    expect(departures(moving, arrivesAt - 1)).toEqual([]);
    expect(ok(moving, { type: "trainTroop", troop: "hunter", count: 1 }).sorties).toEqual([]);
    expect(departures(moving, arrivesAt)).toEqual([arrivesAt]);
  });

  it("tant que la première heure remplit l'énergie, elle laisse les lieux au joueur", () => {
    const state = waiting();
    const energyAt = state.now + 20 * MINUTE;
    const playing = { ...state, energy: MAX, energyAt };
    expect(departures(playing, energyAt - 1)).toEqual([]);
    expect(ok(playing, { type: "trainTroop", troop: "hunter", count: 1 }).sorties).toEqual([]);
    expect(departures(playing, energyAt)).toEqual([energyAt]);
  });

  it.each(["jeu ouvert", "jeu fermé"])(
    "première heure, %s : elle ne prend rien au joueur, et ne repart qu'énergie pleine",
    (play) => {
      const born = createPlayer(7, NOW, NOW, WORLD);
      const { tier, autoHarvest, counters, organelles, resources, troops } = gatherer();
      let state: PlayerState = {
        ...born,
        ...{ tier, autoHarvest, counters, organelles, resources, troops, nextRaidAt: null },
      };
      state = sent(state);
      const seen: PlayerState[] = [];
      for (let minute = 1; minute <= 6 * 60; minute += 1) {
        const now = NOW + minute * MINUTE;
        if (play === "jeu ouvert" && minute <= 50) state = stampPresence(state, now);
        const before = state;
        state = advance(state, now).state;
        seen.push(state);
        const left = state.sorties.length > before.sorties.length;
        if (left && before.sorties.length === 0)
          expect(before.energy, String(minute)).toBeGreaterThanOrEqual(MAX - 1);
        if (state.energyAt <= state.now) expect(state.energy).toBeGreaterThanOrEqual(KEPT);
      }
      expect(seen.some((one) => one.autoNext !== null)).toBe(true);
      expect(seen.slice(60).some((one) => one.sorties.length > 0)).toBe(true);
    },
  );

  it("elle attend le joueur un temps borné, puis reprend à son premier ordre", () => {
    const state = waiting();
    const trips = departures(state, NOW + 20 * DAY_MS);
    const last = trips.at(-1) ?? 0;
    expect(last).toBeGreaterThan(NOW + AWAY - HOUR);
    expect(last).toBeLessThanOrEqual(NOW + AWAY + HOUR);
    const home = advance(state, NOW + 20 * DAY_MS).state;
    const rich = { sugar: 200 * MICRO, bricks: 200 * MICRO, proteins: 200 * MICRO };
    const late = { ...home, resources: rich };
    expect(late.sorties).toEqual([]);
    const back = ok(late, { type: "trainTroop", troop: "hunter", count: 1 });
    expect(sortiesOf(back, "expedition")).toMatchObject([{ auto: true }]);
  });

  it("une absence de vingt jours ne coûte pas plus de tours qu'une absence d'un jour", () => {
    const turns = (from: PlayerState, now: number): number => {
      let count = 0;
      let state = from;
      for (let turn = advanceTurn(state, now); turn !== null; turn = advanceTurn(state, now)) {
        state = turn.state;
        count += 1;
      }
      return count;
    };
    const extra = (days: number): number => {
      const on = sent(gatherer());
      const off = { ...on, autoHarvest: false };
      return turns(on, NOW + days * DAY_MS) - turns(off, NOW + days * DAY_MS);
    };
    expect(extra(20)).toBeLessThanOrEqual(extra(2));
    expect(extra(20)).toBeLessThanOrEqual((5 * AWAY) / REGEN);
  });
});

describe("la récolte qui attend, dans la sauvegarde", () => {
  it("se relit et se réécrit à l'identique, et ne s'écrit que si elle attend", () => {
    const state = waiting();
    const text = serializeState(state);
    expect(deserializeState(text)).toEqual(state);
    expect(serializeState(deserializeState(text))).toBe(text);
    expect(serializeState(gatherer())).not.toContain("autoNext");
  });

  it.each([
    ["un lieu inconnu", { autoNext: "ailleurs" }],
    ["un nombre", { autoNext: 4 }],
    ["une récolte automatique éteinte", { autoHarvest: false }],
  ])("%s est refusé", (_name, change) => {
    const raw = JSON.parse(serializeState(waiting())) as object;
    expect(() => deserializeState(JSON.stringify({ ...raw, ...change }))).toThrow();
  });
});

describe("d'un bond ou par petits pas, la même partie", () => {
  const orders: readonly Order[] = [
    ...PLACES.map((place): Order => ({ type: "sendExpedition", place: place.id })),
    ...PREYS.map((prey): Order => ({
      type: "sendHunt",
      prey: prey.id,
      party: partyOf({ hunter: 5 }),
    })),
    { type: "trainTroop", troop: "hunter", count: 2 },
    { type: "cancelExpedition" },
    { type: "setAutoHarvest", on: true },
    { type: "setAutoHarvest", on: false },
  ];
  const move = fc.record({
    order: fc.constantFrom(...orders),
    wait: fc.integer({ min: 1, max: 90 * MINUTE }),
    cut: fc.integer({ min: 2, max: 6 }),
  });

  it.each([4, 7])("au palier %i, réserves presque pleines ou vides", (tier) => {
    fc.assert(
      fc.property(
        fc.array(move, { minLength: 1, maxLength: 25 }),
        fc.integer({ min: 0, max: 400 }),
        fc.integer({ min: 0, max: MAX }),
        (moves, stock, energy) => {
          const resources = { sugar: stock * MICRO, bricks: stock * MICRO, proteins: 0 };
          let whole = advance(gatherer({ tier, energy, resources }), NOW + 1).state;
          let parts = whole;
          for (const { order, wait, cut } of moves) {
            const until = whole.now + wait;
            const [one, other] = [whole, parts].map((state) => {
              const step = applyOrder(state, order, state.now);
              return step.ok ? step.state : state;
            });
            if (one === undefined || other === undefined) return;
            whole = advance(one, until).state;
            parts = other;
            for (let index = 1; index <= cut; index += 1)
              parts = advance(parts, Math.floor(other.now + (wait * index) / cut)).state;
            expect(parts.sorties).toEqual(whole.sorties);
            expect(parts.resources).toEqual(whole.resources);
            expect(parts.autoNext).toBe(whole.autoNext);
            expect(parts.energy).toBe(whole.energy);
            expect(deserializeState(serializeState(parts))).toEqual(parts);
          }
        },
      ),
      { numRuns: 60 },
    );
  });

  it("chaque lieu coûte moins que ce qu'une jauge pleine laisse au-dessus de la réserve", () => {
    const costs = PLACES.map((place) => placeOffer(place).energy);
    expect(Math.min(...costs)).toBeLessThanOrEqual(MAX - KEPT);
  });
});
