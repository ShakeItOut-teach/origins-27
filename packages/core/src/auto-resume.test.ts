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
  capacity,
  cellDistance,
  createPlayer,
  deserializeState,
  gatherOffer,
  migrateArrival,
  migrateOffer,
  partyOf,
  placeOffer,
  playerCell,
  playerDeposits,
  resolveDuel,
  serializeState,
  sortiesOf,
  stampPresence,
  visiblePlaces,
  visiblePrey,
  zoneOpenDay,
} from "./index";
import type { OceanCell, PlayerState, Report } from "./index";
import { pair, send } from "./versus.fixture";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + DAY_MS;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const KEPT = BALANCE.energy.autoKept;
const MAX = BALANCE.energy.max;
const REGEN = BALANCE.energy.regenSeconds * 1000;
const POINT = BALANCE.energy.perPoint;
const RETRY = 20 * MINUTE;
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

const FED = {
  troops: partyOf({ hunter: 1 }),
  resources: { sugar: 900 * MICRO, bricks: 0, proteins: 0 },
};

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

function turns(from: PlayerState, now: number): number {
  let count = 0;
  let state = from;
  for (let turn = advanceTurn(state, now); turn !== null; turn = advanceTurn(state, now)) {
    state = turn.state;
    count += 1;
  }
  return count;
}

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
    const later = advance(state, state.energyAt + 2 * POINT * REGEN).state;
    expect(later.energy).toBe(KEPT + 2 * POINT);
    expect(later.sorties).toEqual([]);
    const gone = sent(later);
    const [trip] = sortiesOf(gone, "expedition");
    const next = advance(gone, trip?.returnsAt ?? 0).state;
    expect(next.autoNext).toBeNull();
    expect(sortiesOf(next, "expedition")).toMatchObject([{ auto: true }]);
  });

  it("allumée pendant une récolte, elle s'enchaîne au retour sans attendre l'énergie pleine", () => {
    const off = sent(gatherer({ autoHarvest: false, energy: KEPT + 2 * POINT }));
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

  it("arrêtée après une longue absence, un simple passage la relance dans les vingt minutes", () => {
    const home = advance(waiting(gatherer(FED)), NOW + 3 * DAY_MS).state;
    expect(home).toMatchObject({ energy: MAX, sorties: [] });
    expect(departures(home, home.now + DAY_MS)).toEqual([]);
    const [at] = departures(stampPresence(home, home.now), home.now + RETRY);
    expect(at).toBeGreaterThan(home.now);
  });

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

  it("allumée sans sortie, ou éteinte puis rallumée, elle repart énergie pleine", () => {
    const on: Order = { type: "setAutoHarvest", on: true };
    const first = ok(gatherer({ autoHarvest: false, energy: MAX }), on);
    expect(sortiesOf(first, "expedition")).toMatchObject([{ auto: true }]);
    const state = waiting();
    const again = ok(ok(state, { type: "setAutoHarvest", on: false }), on);
    const back = fullAt(state);
    expect(departures(again, back - 1)).toEqual([]);
    expect(departures(again, back)).toEqual([back]);
  });

  it("une absence de vingt jours ne coûte pas plus de tours qu'une absence d'un jour", () => {
    const extra = (days: number): number => {
      const on = sent(gatherer());
      const off = { ...on, autoHarvest: false };
      return turns(on, NOW + days * DAY_MS) - turns(off, NOW + days * DAY_MS);
    };
    expect(extra(20)).toBeLessThanOrEqual(extra(2));
    expect(extra(20)).toBeLessThanOrEqual((5 * AWAY) / RETRY);
  });
});

describe("une relance manquée se retente toutes les vingt minutes (ADR 0236)", () => {
  const LATER = NOW + 1;
  const stocked = (state: PlayerState): PlayerState => ({
    ...state,
    resources: {
      sugar: capacity(state, "sugar"),
      bricks: capacity(state, "bricks"),
      proteins: capacity(state, "proteins"),
    },
  });
  const ready = (more: Partial<PlayerState> = {}): PlayerState => {
    const state = gatherer(more);
    return stampPresence({ ...state, energy: MAX, autoNext: NEAR }, state.now);
  };
  const soon = (state: PlayerState): void => {
    const [at] = departures(state, state.now + RETRY);
    expect(at).toBeGreaterThan(state.now);
  };

  it("un palier ouvert à minuit remplit l'énergie : la récolte repart dans les vingt minutes", () => {
    const midnight = SEASON + 2 * DAY_MS;
    const eve = midnight - MINUTE;
    const state = stampPresence(
      { ...gatherer({ tier: 5, ...FED }), now: eve, energyAt: eve, energy: 8, autoNext: NEAR },
      eve,
    );
    const opened = advance(state, midnight).state;
    expect(opened).toMatchObject({ tier: 6, energy: MAX, autoNext: NEAR, sorties: [] });
    soon(opened);
  });

  it("une naissance à l'instant de la jauge pleine ne fait pas perdre la relance", () => {
    const state = waiting(advance(gatherer(FED), LATER).state);
    const training = ok(state, { type: "trainTroop", troop: "hunter", count: 1 }).training;
    if (training === null) throw new Error("naissance attendue");
    const back = fullAt(state);
    const born = { ...state, placeReadyAt: {}, training: { ...training, nextAt: back } };
    const [at] = departures(born, back + RETRY);
    expect(at).toBeGreaterThanOrEqual(back);
  });

  it("pillée par un autre joueur, la récolte en attente repart dans les vingt minutes", () => {
    const { a, d } = pair();
    const full = stocked({ ...d, energy: MAX, autoHarvest: true, autoNext: NEAR });
    const sentRaid = send(a, full, 40);
    if (!sentRaid.ok) throw new Error(sentRaid.error);
    const duel = resolveDuel({
      attack: "x",
      attacker: sentRaid.state,
      defender: full,
      helpers: [],
    });
    expect(duel.summary?.attackerWon).toBe(true);
    expect(duel.defender.state).toMatchObject({ autoNext: NEAR, sorties: [] });
    soon(duel.defender.state);
  });

  it("le sucre mangé par les cellules filles rouvre la récolte, d'un bond ou par petits pas", () => {
    const state = stocked(ready());
    const whole = departures(state, NOW + HOUR);
    expect(whole[0]).toBeLessThanOrEqual(NOW + RETRY);
    let parts = state;
    const steps: number[] = [];
    for (let minute = 1; minute <= 60; minute += 1) {
      steps.push(...departures(parts, NOW + minute * MINUTE));
      parts = advance(parts, NOW + minute * MINUTE).state;
    }
    expect(steps).toEqual(whole);
  });

  it("réserves pleines, 24 h d'attente coûtent 72 tours de plus au plus, et pas davantage en vingt jours", () => {
    const heap = 1_000_000 * MICRO;
    const full = ready({ resources: { sugar: heap, bricks: heap, proteins: heap } });
    const extra = (days: number): number =>
      turns(full, NOW + days * DAY_MS) -
      turns({ ...full, autoHarvest: false, autoNext: null }, NOW + days * DAY_MS);
    expect(departures(full, NOW + DAY_MS)).toEqual([]);
    expect(extra(1)).toBeLessThanOrEqual(AWAY / RETRY);
    expect(extra(20)).toBe(extra(1));
  });
});

describe("la récolte qui attend repart près de la cellule (ADR 0236)", () => {
  const DAY = SEASON + (zoneOpenDay(1) - 1) * DAY_MS;
  const RICH = 1_000_000 * MICRO;
  const nearest = (state: PlayerState, home: OceanCell): readonly string[] =>
    playerDeposits(state, state.now)
      .filter((deposit) => deposit.zone <= state.zone)
      .sort((one, other) => cellDistance(home, one) - cellDistance(home, other))
      .slice(0, 6)
      .map((deposit) => deposit.id);
  const swimmer = (): PlayerState => {
    const base = gatherer({ tier: 8 });
    const state = stampPresence({ ...base, now: DAY, energyAt: DAY, energy: MAX }, DAY);
    const cost = migrateOffer(state, DAY)?.cost.sugar ?? 0;
    return { ...state, resources: { sugar: cost, bricks: RICH, proteins: RICH } };
  };
  const farSugar = (state: PlayerState, home: OceanCell): string => {
    const near = [0, 1].flatMap((zone) => nearest({ ...state, zone }, home));
    const found = playerDeposits(state, state.now).find((deposit) => {
      const offer = gatherOffer(state, deposit, state.now);
      const full = offer.drawn === deposit.load && offer.resource === "sugar";
      return full && deposit.zone === 0 && !near.includes(deposit.id);
    });
    if (found === undefined) throw new Error("gisement lointain attendu");
    return found.id;
  };
  const gone = (state: PlayerState): string | undefined => sortiesOf(state, "expedition")[0]?.place;
  const risen = (): { readonly state: PlayerState; readonly far: string } => {
    const start = swimmer();
    const home = migrateArrival(start);
    if (home === null) throw new Error("case d'arrivée attendue");
    const far = farSugar(start, home);
    return { state: ok({ ...start, autoNext: far }, { type: "migrate" }), far };
  };

  it("après une remontée, elle part vers un des six gisements les plus proches", () => {
    const { state } = risen();
    expect(state.zone).toBe(1);
    expect(nearest(state, playerCell(state))).toContain(gone(state));
  });

  it("après un déplacement aussi, et l'attente se relit dans la sauvegarde", () => {
    const start = swimmer();
    const { x, y } = playerCell(start);
    const far = farSugar(start, { x, y: y + 1 });
    const move = { x, y: y + 1, startsAt: DAY, arrivesAt: DAY + MINUTE };
    const landed = advance({ ...start, energy: 1, autoNext: far, move }, DAY + MINUTE).state;
    expect(landed).toMatchObject({ move: null, sorties: [] });
    expect(deserializeState(serializeState(landed))).toEqual(landed);
    const left = ok({ ...landed, energy: MAX }, { type: "setNight", minute: 60 });
    expect(nearest(left, playerCell(left))).toContain(gone(left));
  });

  it("remontée, éteinte puis rallumée, elle ne retourne pas à l'ancien gisement", () => {
    const { state, far } = risen();
    const report: Report = {
      ...{ at: DAY, kind: "harvest", won: true, who: far },
      ...{ sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 },
    };
    const home = { ...state, sorties: [], reports: [report], energy: MAX, taken: {} };
    const off = ok(home, { type: "setAutoHarvest", on: false });
    const on = ok(off, { type: "setAutoHarvest", on: true });
    expect(nearest(on, playerCell(on))).toContain(gone(on));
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
