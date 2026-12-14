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
 * de l'empreinte ; la version 21, le cliché de présence, absent ici (rien ne le pose dans le moteur) ;
 * la version 22, la file des naissances, vide ici et donc pas écrite (ADR 0096) ; la version 23,
 * l'attaque annoncée (ADR 0105), retirée ici ; la version 24, les quatre bâtiments de
 * l’ADR 0104, jamais bâtis ici et retirés de l’empreinte ; la version 25, la raison d’un
 * demi-tour (ADR 0105), sans demi-tour ici ; la version 26, le rang des cellules filles (lot 3),
 * retiré lui aussi.
 * L'empreinte reste ainsi comparable à celle d'avant.
 */
function asVersion11(state: PlayerState): string {
  const parsed = JSON.parse(serializeState(state)) as Record<string, unknown>;
  // L'attaque annoncée (version 23) n'existait pas dans la version 11.
  delete parsed.incoming;
  // Le rang des cellules filles (version 26) non plus.
  delete parsed.troopRank;
  delete parsed.rankResearch;
  const { version, place, move, undo, ...rest } = parsed;
  const organelles = rest.organelles;
  if (version !== 26) throw new Error("une autre version");
  if (typeof organelles !== "object" || organelles === null) throw new Error("sans organites");
  const { plasmid, reticulum, symbiosome, junctions, ...older } = organelles as Record<
    string,
    unknown
  >;
  if ([plasmid, reticulum, symbiosome, junctions].some((level) => level !== 0)) {
    throw new Error("un bâtiment de l’ADR 0104 bâti");
  }
  if (place !== null || move !== null) throw new Error("une absence sans déplacement");
  if (undo !== undefined && (typeof undo !== "object" || undo === null)) {
    throw new Error("une minute pour annuler mal écrite");
  }
  // Les organites gardent leur place dans la sauvegarde : l’empreinte dépend de l’ordre des clés.
  const kept = Object.entries(rest).map(([key, entry]) => [
    key,
    key === "organelles" ? older : entry,
  ]);
  return withoutFoeAt({ version: 11, ...Object.fromEntries(kept) });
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
          "f25a8c6b 3ac01d8d 0",
          "a5299db4 e5429193 10",
          "7b33a517 741638a5 17",
          "bfe15548 28fb3180 2992",
          "04982779 741638a5 0",
          "652bd923 741638a5 93",
          "88782852 11e9882d 2935",
          "5ff03210 741638a5 0",
          "b1b6f7dc d592ef64 2",
          "c4474089 741638a5 0",
          "606f9890 bd1cfa28 2996",
          "c1621649 2b5de80d 966",
          "db23f0d6 2c7f6a4f 1",
          "bb21f922 5d773615 2775",
          "db0374b1 636eca5d 430",
          "1bcca356 741638a5 4",
          "e8bf64b9 741638a5 226",
          "47a3678f 741638a5 315",
          "d2a0f694 741638a5 2",
          "b8a97b2f 741638a5 32",
          "6126607b 19216b8b 2565",
          "273b03d1 be984941 2625",
          "c79a3c0c 6c17169c 2993",
          "06572761 741638a5 0",
          "e96d3c1d 741638a5 67",
          "9016c6ba 741638a5 134",
          "b257f051 c78e9805 2146",
          "fdf4028d 741638a5 37",
          "19f390d6 9cad0ff2 195",
          "34838c08 741638a5 144",
          "f2db6e40 741638a5 194",
          "405a2673 5e0ce429 6",
          "6132df34 2c97cc88 1798",
          "b71f672f 8544bfe5 2996",
          "3ef43cbf 407f1652 2",
          "2ea05bd5 c793e620 1479",
          "8d0e208c 330c21cb 204",
          "e2c9aa36 fb84eaa2 10",
          "f67a58be 09344b7b 2869",
          "f3eb54d4 741638a5 123",
          "cc3038f9 9a116b95 2345",
          "3445747a 741638a5 116",
          "f4c82fbb 741638a5 0",
          "514a23ea e40795c9 1070",
          "be33430d 994d5d0d 2741",
          "ba95fbbf 741638a5 190",
          "7794e28a 741638a5 0",
          "21d37fd3 741638a5 23",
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
            "f5d27f20 88fa482c 280",
            "4b6b6d69 7f3efce8 1079",
            "34298c81 9205a7d4 1417",
            "e310dec4 82d19330 2",
            "db8cf52d 24a36f09 482",
            "02e6ab64 741638a5 94",
            "a63a370e e8fcd2dc 1137",
            "afa589f8 d9df505c 2",
            "5bb94482 feeb2dd9 4",
            "c33af6e0 097186ef 565",
            "4a00ce23 f1c67c69 1179",
            "348b7ca6 741638a5 138",
            "9d07db09 cf4fc7f5 1",
            "1e160973 19bf141c 7",
            "c1523eec 0972338b 364",
            "46ede49f 8e2184a7 0",
            "d95298ef a924454c 0",
            "bcd03c9c 84413d9b 579",
            "025d3b1b 3bf2849c 312",
            "134bfd3a 18400eed 1326",
            "686f1ea2 e591e0d3 963",
            "058999e4 13aeb641 9",
            "47e8c1f8 e689525f 1187",
            "5ac974c0 1d038f1b 1385",
            "08a80beb 741638a5 855",
            "514cbe24 741638a5 5",
            "a5a8fb65 27e641f3 1493",
            "f0fbcd0f 6a0f2bc2 1232",
            "c98f82a0 741638a5 0",
            "f4b9c769 9bafcae4 5",
            "d13a854e 44e9f7f5 583",
            "7e42a316 741638a5 344",
            "71873321 0b67c49f 1061",
            "c383283a 954fa0cb 2",
            "bb33f7e8 eed42f92 1079",
            "20022348 83445ea4 5",
            "5219b76f 37df70cd 749",
            "2b0b1069 126638cd 995",
            "1ca01e9c fc93e2e3 1",
            "c6034ac6 741638a5 0",
            "1ce376a4 d41f0e4e 556",
            "cab57e18 741638a5 0",
            "5f10692e c12174ec 10",
            "bc9285a8 741638a5 0",
            "46ef90de 741638a5 9",
            "cdeb1359 733b3107 760",
            "a9c9ba22 7a4df3b2 567",
            "a90a220f a815f0e4 1490",
            "57c53679 73e03c63 710",
            "33f749f8 f01ba297 101",
            "faf1682a 86d7a0a5 69",
            "87cce586 741638a5 183",
            "506983c9 022071e7 1105",
            "f3a506a4 780af82f 134",
            "465f3fb3 776c7eb0 1014",
            "41676861 885b6ad4 3",
            "1e1d2062 741638a5 0",
            "58a80086 df0adf45 523",
            "8e8d68f3 e3051377 1084",
            "85960b5c 48e5c158 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"5846c377 741638a5 156"`);
  });
});
