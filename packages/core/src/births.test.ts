import type { TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DAY_MS, MICRO, advance, applyOrder, createPlayer, partyOf, serializeState } from "./index";
import type { GameEvent, PlayerState, Step } from "./index";

const SEASON = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };
/** Des milliers de naissances rattrapées une par une : plus long qu'un test ordinaire. */
const SLOW_MS = 120_000;

/** Une partie où des cellules filles naissent pendant l'absence du joueur. */
interface Absence {
  readonly seed: number;
  readonly tier: number;
  readonly day: number;
  readonly offsetMs: number;
  readonly troop: TroopId;
  readonly count: number;
  readonly nursery: number;
  readonly home: number;
  /** Sucre en réserve après la commande, en unités. */
  readonly sugar: number;
  readonly vacuole: number;
  readonly build: boolean;
  readonly absenceMs: number;
}

const absences = fc.record({
  seed: fc.integer({ min: 1, max: 1_000_000 }),
  tier: fc.integer({ min: 4, max: 12 }),
  day: fc.integer({ min: 1, max: 25 }),
  offsetMs: fc.integer({ min: 0, max: DAY_MS - 1 }),
  troop: fc.constantFrom<TroopId>("hunter", "armored", "swift"),
  count: fc.integer({ min: 1, max: 3000 }),
  nursery: fc.integer({ min: 1, max: 5 }),
  home: fc.integer({ min: 0, max: 400 }),
  sugar: fc.oneof(
    fc.integer({ min: 0, max: 50 }),
    fc.integer({ min: 0, max: 20_000 }),
    fc.integer({ min: 0, max: 5_000_000 }),
  ),
  vacuole: fc.integer({ min: 1, max: 8 }),
  build: fc.boolean(),
  absenceMs: fc.oneof(
    fc.integer({ min: 0, max: 3_600_000 }),
    fc.integer({ min: 0, max: 3 * DAY_MS }),
  ),
});

/** Le joueur à l'instant de la commande, la file de naissances lancée. */
function ordered(absence: Absence): PlayerState {
  const start = SEASON + (absence.day - 1) * DAY_MS + absence.offsetMs;
  const base = createPlayer(absence.seed, SEASON, start, WORLD);
  const cost = absence.count * 40;
  const ready: PlayerState = {
    ...base,
    tier: absence.tier,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    mutations: ["thrift"],
    organelles: { ...base.organelles, vacuole: absence.vacuole, nursery: absence.nursery },
    resources: {
      sugar: (absence.sugar + cost + 400) * MICRO,
      bricks: (cost + 400) * MICRO,
      proteins: 100 * MICRO,
    },
    troops: { ...partyOf(), hunter: absence.home },
    shieldUntil: 0,
  };
  let state = advance(ready, start).state;
  if (absence.build) {
    const built = applyOrder(state, { type: "build", organelle: "vacuole" }, start);
    if (built.ok) state = built.state;
  }
  const order = { type: "trainTroop", troop: absence.troop, count: absence.count } as const;
  const trained = applyOrder(state, order, start);
  return trained.ok ? trained.state : state;
}

function born(event: GameEvent): number {
  if (event.type !== "troopBorn") return 0;
  return "count" in event && typeof event.count === "number" ? event.count : 1;
}

/** Empreinte courte d'un texte (FNV-1a, 32 bits). */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * Ce qui doit rester identique quand les naissances se rattrapent par lots : la sauvegarde
 * entière, tous les autres événements dans leur ordre, et le nombre de naissances.
 */
function digest(step: Step): string {
  const others = step.events.filter((event) => event.type !== "troopBorn");
  const total = step.events.reduce((sum, event) => sum + born(event), 0);
  return `${fingerprint(serializeState(step.state))} ${fingerprint(JSON.stringify(others))} ${String(total)}`;
}

function caught(absence: Absence): Step {
  const state = ordered(absence);
  return advance(state, state.now + absence.absenceMs);
}

/** La même absence rattrapée en s'arrêtant à chaque naissance : une seule par appel. */
function oneByOne(absence: Absence): Step {
  let state = ordered(absence);
  const end = state.now + absence.absenceMs;
  const events: GameEvent[] = [];
  while (state.training !== null && state.training.nextAt <= end) {
    const step = advance(state, state.training.nextAt);
    events.push(...step.events);
    state = step.state;
  }
  const last = advance(state, end);
  return { state: last.state, events: [...events, ...last.events] };
}

describe("rattraper les naissances : le résultat d'avant, figé", () => {
  it(
    "des absences tirées au sort donnent exactement l'état calculé naissance par naissance",
    () => {
      const cases = fc.sample(absences, { seed: 27, numRuns: 48 });
      expect(cases.map((absence) => digest(caught(absence)))).toMatchInlineSnapshot(`
      [
        "17bbbe8d 094fff0b 0",
        "1ddaa912 ec9b330e 10",
        "ca0b064c 741638a5 17",
        "cafa57e4 34ccd19d 2992",
        "9c8ef684 741638a5 0",
        "8b9852ea 741638a5 93",
        "f2cdd8f7 c8ee5261 2935",
        "1e59ff61 741638a5 0",
        "bdccf52e da381ace 2",
        "6b874038 741638a5 0",
        "a4608aa2 45ef9fdc 2996",
        "74f08628 687d7a9c 966",
        "0c935b1c 56231ec1 1",
        "50c3b870 e7d95baa 2775",
        "13a4a562 72565e65 430",
        "a7fcafbc 741638a5 4",
        "c15da6a6 741638a5 226",
        "bcc77556 741638a5 315",
        "c49f9e68 741638a5 2",
        "031c3fd5 741638a5 32",
        "928d9efb 87b1c849 2565",
        "8249a064 d305f001 2625",
        "6c9a87d4 d75d0579 2993",
        "236a1536 741638a5 0",
        "7f926c54 741638a5 67",
        "e3ffcdd8 741638a5 134",
        "c7e6c761 db3c0a18 2146",
        "32b2a9c4 741638a5 37",
        "1f56aac7 9cad0ff2 195",
        "e4331474 741638a5 144",
        "9f79c416 741638a5 194",
        "874999d9 b9fad97a 6",
        "4afd4f6a 18d87b83 1798",
        "8cc8e98e e86af2f0 2996",
        "021236c3 286a7da8 2",
        "74c68bed d7a68387 1479",
        "0b32e2c3 8247d0b5 204",
        "e230e3eb 7f615295 10",
        "c4ca3613 48fba6bc 2869",
        "09d8ba12 741638a5 123",
        "f920c5c9 06adba2c 2345",
        "b8f241ef 741638a5 116",
        "dc6fd0f6 741638a5 0",
        "f994b2a7 51030ce6 1070",
        "4c9f5d7d 2f2b172d 2741",
        "ae7df97f 741638a5 190",
        "95df8f16 741638a5 0",
        "5174b952 2f8ebefa 23",
      ]
    `);
    },
    SLOW_MS,
  );

  it(
    "propriété : en une fois ou naissance par naissance, le même état",
    () => {
      fc.assert(
        fc.property(absences, (absence) => {
          expect(digest(caught(absence))).toBe(digest(oneByOne(absence)));
        }),
        { seed: 2027, numRuns: 30 },
      );
    },
    SLOW_MS,
  );
});
