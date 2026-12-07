import type { TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  partyOf,
  serializeState,
} from "./index";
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

/** Ce qui manquait aux premières absences : production de sucre, armée mêlée, réserve pleine. */
interface Extra {
  readonly mitochondrion: number;
  readonly armored: number;
  readonly swift: number;
  /** Réserve de sucre amenée à ce nombre d'unités sous son plafond, ou laissée telle quelle. */
  readonly belowCap: number | null;
}

const NO_EXTRA: Extra = { mitochondrion: 0, armored: 0, swift: 0, belowCap: null };

/** Autour de la crise de saison (jour 19, palier 11 et plus), avec tout ce qui précède. */
const richAbsences = fc.tuple(
  fc.record({
    seed: fc.integer({ min: 1, max: 1_000_000 }),
    tier: fc.integer({ min: 8, max: 12 }),
    day: fc.integer({ min: 16, max: 21 }),
    offsetMs: fc.integer({ min: 0, max: DAY_MS - 1 }),
    troop: fc.constantFrom<TroopId>("hunter", "armored", "swift"),
    count: fc.integer({ min: 1, max: 1500 }),
    nursery: fc.integer({ min: 1, max: 5 }),
    home: fc.integer({ min: 0, max: 400 }),
    sugar: fc.oneof(fc.integer({ min: 0, max: 50 }), fc.integer({ min: 0, max: 20_000 })),
    vacuole: fc.integer({ min: 1, max: 8 }),
    build: fc.boolean(),
    absenceMs: fc.oneof(
      fc.integer({ min: 0, max: 6 * 3_600_000 }),
      fc.integer({ min: 0, max: 3 * DAY_MS }),
    ),
  }),
  fc.record({
    mitochondrion: fc.integer({ min: 0, max: 5 }),
    armored: fc.integer({ min: 0, max: 300 }),
    swift: fc.integer({ min: 0, max: 300 }),
    belowCap: fc.option(fc.integer({ min: 0, max: 200 })),
  }),
);

/** Le joueur à l'instant de la commande, la file de naissances lancée. */
function ordered(absence: Absence, extra: Extra = NO_EXTRA): PlayerState {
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
    organelles: {
      ...base.organelles,
      vacuole: absence.vacuole,
      nursery: absence.nursery,
      mitochondrion: extra.mitochondrion,
    },
    resources: {
      sugar: (absence.sugar + cost + 400) * MICRO,
      bricks: (cost + 400) * MICRO,
      proteins: 100 * MICRO,
    },
    troops: { ...partyOf(), hunter: absence.home, armored: extra.armored, swift: extra.swift },
    shieldUntil: 0,
  };
  let state = advance(filled(ready, cost, extra.belowCap), start).state;
  if (absence.build) {
    const built = applyOrder(state, { type: "build", organelle: "vacuole" }, start);
    if (built.ok) state = built.state;
  }
  const order = { type: "trainTroop", troop: absence.troop, count: absence.count } as const;
  const trained = applyOrder(state, order, start);
  return trained.ok ? trained.state : state;
}

/** La réserve de sucre juste sous son plafond une fois la commande payée. */
function filled(state: PlayerState, cost: number, belowCap: number | null): PlayerState {
  if (belowCap === null) return state;
  const sugar = capacity(state, "sugar") + (cost - belowCap) * MICRO;
  return { ...state, resources: { ...state.resources, sugar: Math.max(0, sugar) } };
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
 * Sans la case de l'autre camp dans le détail des combats : c'est tout ce que la version 13 ajoute
 * (ADR 0063). Les événements la portent aussi, depuis le même jour.
 */
function withoutFoeAt(value: unknown): string {
  return JSON.stringify(value, (key, entry: unknown) => (key === "foeAt" ? undefined : entry));
}

/**
 * La sauvegarde écrite comme en version 11, celle du jour où ces empreintes ont été figées : la
 * version 12 n'ajoute que la case propre et le trajet (R-141), vides ici ; la version 13, la case
 * de l'autre camp dans le détail des combats ; la version 14, les tutos récompensés, absents ici
 * (ADR 0070). L'empreinte reste ainsi comparable à celle d'avant.
 */
function asVersion11(state: PlayerState): string {
  const { version, place, move, ...rest } = JSON.parse(serializeState(state)) as Record<
    string,
    unknown
  >;
  if (version !== 14) throw new Error("une autre version");
  if (place !== null || move !== null) throw new Error("une absence sans déplacement");
  return withoutFoeAt({ version: 11, ...rest });
}

/**
 * Ce qui doit rester identique quand les naissances se rattrapent par lots : la sauvegarde
 * entière, tous les autres événements dans leur ordre, et le nombre de naissances.
 */
function digest(step: Step): string {
  const others = step.events.filter((event) => event.type !== "troopBorn");
  const total = step.events.reduce(
    (sum, event) => sum + (event.type === "troopBorn" ? (event.count ?? 1) : 0),
    0,
  );
  return `${fingerprint(asVersion11(step.state))} ${fingerprint(withoutFoeAt(others))} ${String(total)}`;
}

function caught(absence: Absence, extra: Extra = NO_EXTRA): Step {
  const state = ordered(absence, extra);
  return advance(state, state.now + absence.absenceMs);
}

/** La même absence rattrapée en s'arrêtant à chaque naissance : une seule par appel. */
function oneByOne(absence: Absence, extra: Extra = NO_EXTRA): Step {
  let state = ordered(absence, extra);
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
          "7ca8bc48 2274b5a4 10",
          "ca0b064c 741638a5 17",
          "ea75badb 4b1a7b4b 2992",
          "9c8ef684 741638a5 0",
          "8b9852ea 741638a5 93",
          "92fbc1a6 a289cad0 2935",
          "1e59ff61 741638a5 0",
          "bdccf52e da381ace 2",
          "6b874038 741638a5 0",
          "4e76495f e7f96b95 2996",
          "8914b1b2 98245e2b 966",
          "8cd20c7d 6b905be9 1",
          "6ac840ec cbf35eb1 2775",
          "13a4a562 72565e65 430",
          "a7fcafbc 741638a5 4",
          "c15da6a6 741638a5 226",
          "bcc77556 741638a5 315",
          "c49f9e68 741638a5 2",
          "031c3fd5 741638a5 32",
          "90717bc8 513bdc5c 2565",
          "753e1dff 40a72924 2625",
          "78bc1da0 360deec3 2993",
          "236a1536 741638a5 0",
          "7f926c54 741638a5 67",
          "e3ffcdd8 741638a5 134",
          "fb19dd4b 0f6ef92a 2146",
          "32b2a9c4 741638a5 37",
          "1f56aac7 9cad0ff2 195",
          "e4331474 741638a5 144",
          "9f79c416 741638a5 194",
          "53f3d20f d14bc188 6",
          "0798d85b 326dbd3f 1798",
          "277cedda 3dddce01 2996",
          "c4f6bda5 fa653662 2",
          "a7634c43 eb52e594 1479",
          "0b32e2c3 8247d0b5 204",
          "e230e3eb 7f615295 10",
          "d130fe9a 5dcd57b5 2869",
          "09d8ba12 741638a5 123",
          "3fe77271 477dd0c7 2345",
          "b8f241ef 741638a5 116",
          "dc6fd0f6 741638a5 0",
          "1ae22b3e d768a882 1070",
          "9c38881d 43db375d 2741",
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

  it(
    "avec production de sucre, armée mêlée, réserve pleine, autour de la crise : l'état d'avant",
    () => {
      const cases = fc.sample(richAbsences, { seed: 19, numRuns: 60 });
      expect(cases.map(([absence, extra]) => digest(caught(absence, extra))))
        .toMatchInlineSnapshot(`
          [
            "7dcb34a2 4c9e3f14 280",
            "1b8448a7 15cb7f37 1079",
            "3d7adb9c 94604967 1417",
            "455baf5f 41f43b9f 2",
            "10a7c5bc 68983266 482",
            "33f9eb69 741638a5 94",
            "66bde405 c4558be8 1137",
            "05f1a114 cfbcd245 2",
            "2687d9f8 8a9920da 4",
            "c0db68c6 a8652f0c 565",
            "a9b9f077 6df7c615 1179",
            "bfdf0052 d2fc3389 138",
            "064b1c38 4eb6fee8 1",
            "e7ff9156 c0e58b50 7",
            "08c3c33b 37173026 364",
            "463a263f 1db5f2c3 0",
            "9a270eaa 4022f37d 0",
            "4ae682ce f21d57ef 579",
            "3aa02594 e48e76b3 312",
            "e5340860 49f9e8a7 1326",
            "c0a77d36 370ef49c 963",
            "14eb4015 394d3160 9",
            "ead3516f ab547593 1187",
            "b61038d3 914b9d35 1385",
            "08a80beb 741638a5 855",
            "2f8316df ab272d5d 5",
            "e8d58754 3c285450 1493",
            "e51fed42 37dc49f3 1232",
            "e0e0cccd 741638a5 0",
            "19f7db92 6c0c0b3f 5",
            "73b51e70 8ec671e3 583",
            "13d17eb7 5fac3f5a 344",
            "5dc9a44f 63258506 1061",
            "2fb7b170 dce051db 2",
            "76e4d640 f3bf79ec 1079",
            "000f09e4 4773f612 5",
            "396c4e93 9f480021 749",
            "99376d50 54b0568c 995",
            "6bb3fabe 3b3f24bf 1",
            "64a8cc48 741638a5 0",
            "8174698c 997a9202 556",
            "1d393a09 741638a5 0",
            "d713c939 28c481fa 10",
            "d5d44703 741638a5 0",
            "24a74c97 741638a5 9",
            "fea610f5 d5f3dd00 760",
            "83f2a48c f98ab0c0 567",
            "6a26a227 4fafdb5b 1490",
            "e4d2a350 bd0df552 710",
            "e546e0cc cdaed685 101",
            "a10acfa9 00f3a134 69",
            "270d0d1e 741638a5 183",
            "eb6a5a47 3b8403a6 1105",
            "d9f8a0ba 96e24370 134",
            "6d153c24 1a3e34b6 1014",
            "97675118 67a45514 3",
            "2ec90a25 741638a5 0",
            "5ae29b12 df4148a5 523",
            "d2a21823 0fa34ac9 1084",
            "ccde1449 c338a0e4 866",
          ]
        `);
    },
    SLOW_MS,
  );

  it(
    "propriété, autour de la crise : en une fois ou naissance par naissance, le même état",
    () => {
      fc.assert(
        fc.property(richAbsences, ([absence, extra]) => {
          expect(digest(caught(absence, extra))).toBe(digest(oneByOne(absence, extra)));
        }),
        { seed: 1919, numRuns: 12 },
      );
    },
    SLOW_MS,
  );

  it("pendant la crise, la production suit le rang, donc les cellules : l'état d'avant", () => {
    // Trouvé par la propriété : le lot gardait la production du début pour toutes ses naissances.
    const absence: Absence = {
      seed: 1,
      tier: 8,
      day: 19,
      offsetMs: 0,
      troop: "hunter",
      count: 656,
      nursery: 4,
      home: 206,
      sugar: 3688,
      vacuole: 3,
      build: false,
      absenceMs: 1_782_768,
    };
    const extra: Extra = { mitochondrion: 4, armored: 106, swift: 248, belowCap: null };
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"68de6998 741638a5 156"`);
  });
});
