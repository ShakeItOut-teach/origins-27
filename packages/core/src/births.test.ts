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
 * (ADR 0070) ; la version 15, le pigment de la cellule, absent ici (ADR 0075) ; les versions 16 à
 * 18, les branches des 27 chemins, absentes ici aussi ; la version 19, les ennemis déjà pillés,
 * absents ici (ADR 0080) ; la version 20, la minute pour annuler un lancement (QV-12), retirée
 * de l'empreinte. L'empreinte reste ainsi comparable à celle d'avant.
 */
function asVersion11(state: PlayerState): string {
  const { version, place, move, undo, ...rest } = JSON.parse(serializeState(state)) as Record<
    string,
    unknown
  >;
  if (version !== 20) throw new Error("une autre version");
  if (place !== null || move !== null) throw new Error("une absence sans déplacement");
  if (undo !== undefined && (typeof undo !== "object" || undo === null)) {
    throw new Error("une minute pour annuler mal écrite");
  }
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
          "17bbbe8d 3ac01d8d 0",
          "fa9e1dce a3b877d2 10",
          "ca0b064c 741638a5 17",
          "41bd09e0 ff181078 2992",
          "9c8ef684 741638a5 0",
          "8b9852ea 741638a5 93",
          "e64fc917 2a1878ca 2935",
          "1e59ff61 741638a5 0",
          "bdccf52e da381ace 2",
          "6b874038 741638a5 0",
          "c39c29f8 007cbfa9 2996",
          "fc68c4ac a717e9e2 966",
          "b7fc4224 b5d850c7 1",
          "518d4df2 6b049e0a 2775",
          "13a4a562 72565e65 430",
          "a7fcafbc 741638a5 4",
          "c15da6a6 741638a5 226",
          "bcc77556 741638a5 315",
          "c49f9e68 741638a5 2",
          "031c3fd5 741638a5 32",
          "06d566a5 01e12c98 2565",
          "2041176e f924f742 2625",
          "b1ca34af 5fb25912 2993",
          "236a1536 741638a5 0",
          "7f926c54 741638a5 67",
          "e3ffcdd8 741638a5 134",
          "97252c1e 8fdd6093 2146",
          "32b2a9c4 741638a5 37",
          "1f56aac7 9cad0ff2 195",
          "e4331474 741638a5 144",
          "9f79c416 741638a5 194",
          "6b29e588 0f22892f 6",
          "0ea36cc5 f469f8f8 1798",
          "09845b3f 72b1129a 2996",
          "20b08ee2 49fd2dc0 2",
          "2c8fdf46 722eb4bb 1479",
          "0b32e2c3 8247d0b5 204",
          "e230e3eb fb84eaa2 10",
          "d1192126 e295af5a 2869",
          "09d8ba12 741638a5 123",
          "a0d475df 23646129 2345",
          "b8f241ef 741638a5 116",
          "dc6fd0f6 741638a5 0",
          "05dffd26 502bf265 1070",
          "18aefd37 1aacf063 2741",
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
            "d36059af f1244d67 280",
            "8bf176d9 d70d2713 1079",
            "26affd50 e40a477c 1417",
            "6cfba441 182fa3d0 2",
            "3d993558 4553a2cb 482",
            "23ee76d0 741638a5 94",
            "7bce1f85 3635d92e 1137",
            "8b5a60b1 d8a5e430 2",
            "baaf7654 d7f08527 4",
            "2d016d09 da91c940 565",
            "e1dcdb53 cef8ffa2 1179",
            "25c873b0 83547b74 138",
            "81673760 6ecf8796 1",
            "fa913416 e79d133c 7",
            "94bcb3a1 7ff051db 364",
            "0b879312 8e2184a7 0",
            "b151b881 a924454c 0",
            "e90084e8 61570250 579",
            "99b70c11 73282a77 312",
            "e589e792 e7dd50b1 1326",
            "279f05cc 885a57ce 963",
            "b18e8190 f1bebb87 9",
            "880f758c 04b04cf5 1187",
            "0958cc2a ae4fd9f0 1385",
            "08a80beb 741638a5 855",
            "bdb59934 d5d7ea4d 5",
            "5b88be04 57ac3fb0 1493",
            "72034fd2 7fa0a1ed 1232",
            "c2b45c12 741638a5 0",
            "9df77f86 d7dc6a69 5",
            "50dcef8b 8b4167a0 583",
            "525dce1d d784db0b 344",
            "013419cc 9aa04cc3 1061",
            "7d7910d7 a6304c5c 2",
            "76e4d640 f3bf79ec 1079",
            "9d788f27 a5ee124b 5",
            "ac6f2671 d86dfe19 749",
            "31fdb32c e369c460 995",
            "abdbbb36 cf5fc0e9 1",
            "64a8cc48 741638a5 0",
            "f0df198b efae2cde 556",
            "72df6a6a 741638a5 0",
            "90a54b6a 67a8809c 10",
            "a2fff96a 741638a5 0",
            "46ef90de 741638a5 9",
            "92094710 acb2dcbd 760",
            "d5493d3d dd677a68 567",
            "191f7a28 453e954a 1490",
            "e4d2a350 bd0df552 710",
            "66f14944 63d14476 101",
            "2c19eac7 5ace6166 69",
            "7eb4ee4b 741638a5 183",
            "7849bd9c 868231a7 1105",
            "8f326c87 f90c5360 134",
            "27403547 5de2a856 1014",
            "ae68da15 5c1225e7 3",
            "fd699b06 741638a5 0",
            "5ae29b12 df4148a5 523",
            "de96533c 7383cfa2 1084",
            "55667768 493f598b 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"3cdb978b 741638a5 156"`);
  });
});
