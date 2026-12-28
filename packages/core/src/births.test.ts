import type { TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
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
import { BOOST_MS } from "./boost";
import { fingerprint } from "./fingerprint.fixture";
import { withSingleSorties } from "./save-former.fixture";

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
  const base = {
    ...createPlayer(absence.seed, SEASON, start, WORLD),
    energyAt: start,
    firstHour: null,
  };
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
      symbiosome: 0,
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

/**
 * Sans la case de l'autre camp dans le détail des combats : c'est tout ce que la version 13 ajoute
 * (ADR 0063). Les événements la portent aussi, depuis le même jour. Sans le niveau de la Paroi ni
 * le héros d'un camp non plus (version 31, ADR 0146) : ils racontent le combat sans le changer.
 */
function withoutFoeAt(value: unknown): string {
  const without = (entry: object, dropped: string): object =>
    Object.fromEntries(Object.entries(entry).filter(([name]) => name !== dropped));
  return JSON.stringify(value, (key, entry: unknown) => {
    if (key === "foeAt") return undefined;
    if (typeof entry !== "object" || entry === null) return entry;
    if ("type" in entry && String(entry.type).startsWith("leviathan"))
      return without(entry, "battle");
    if ("kind" in entry && entry.kind === "leviathan") return without(entry, "battle");
    if ("key" in entry && entry.key === "wall") return without(entry, "level");
    if ("lines" in entry && "total" in entry)
      return { ...without(entry, "hero"), lines: withoutRoundedBonus(entry.lines) };
    return entry;
  });
}

function withoutRoundedBonus(lines: unknown): unknown {
  const rounded = (entry: { key: string; value: number }): boolean =>
    entry.value === 0 && ["attackBonus", "defenseBonus"].includes(entry.key);
  return (lines as { key: string; value: number }[]).filter((entry) => !rounded(entry));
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
 * retiré lui aussi ; la version 27, les héros (ADR 0135), retirés de même ; la version 28, qui
 * efface l’Emballeur et l’Estomac (ADR 0136), ne change pas la forme : seul le numéro diffère ;
 * la version 29, le coffre de plus des tâches, est dans les héros, retirés ; la version 30, les
 * trois recherches des héros, à 0 ici et retirées des évolutions ; la version 31, les espionnages
 * des rapports, le héros et le niveau de la Paroi d'un combat (ADR 0146), retirés du détail des
 * combats par `withoutFoeAt` ; la version 32 réunit les deux ; la version 33, les coffres de plus
 * ouverts, dans les héros retirés, et le bonus d’attaque d’une attaque en route, absent ici.
 * L’empreinte reste ainsi comparable à celle d’avant.
 */
function asVersion11(state: PlayerState): string {
  const parsed = withSingleSorties(JSON.parse(serializeState(state)) as Record<string, unknown>);
  // L'attaque annoncée (version 23) n'existait pas dans la version 11.
  delete parsed.incoming;
  // Le rang des cellules filles (version 26) non plus.
  delete parsed.troopRank;
  delete parsed.rankResearch;
  // Les héros (version 27, ADR 0135) non plus.
  delete parsed.heroes;
  const { version, place, move, undo, ...rest } = parsed;
  const organelles = rest.organelles;
  if (version !== SAVE_VERSION) throw new Error("une autre version");
  if (typeof organelles !== "object" || organelles === null) throw new Error("sans organites");
  const { plasmid, reticulum, symbiosome, junctions, spliceosome, ...older } = organelles as Record<
    string,
    unknown
  >;
  // Les trois recherches des héros (version 30) non plus.
  const { ferocity, rampart, current, ...evolutions } = rest.evolutions as Record<string, unknown>;
  const alliance = rest.alliance as { tech: Record<string, unknown> } | null;
  if (alliance !== null) {
    delete alliance.tech.donations;
    delete alliance.tech.helping;
  }
  if ([ferocity, rampart, current].some((level) => level !== 0)) {
    throw new Error("une recherche des héros exprimée");
  }
  if ([plasmid, reticulum, symbiosome, junctions, spliceosome].some((level) => level !== 0)) {
    throw new Error("un bâtiment de l’ADR 0104 bâti");
  }
  if (place !== null || move !== null) throw new Error("une absence sans déplacement");
  if (undo !== undefined && (typeof undo !== "object" || undo === null)) {
    throw new Error("une minute pour annuler mal écrite");
  }
  // Les organites gardent leur place dans la sauvegarde : l’empreinte dépend de l’ordre des clés.
  const kept = Object.entries(rest).map(([key, entry]) => {
    if (key === "boostMs") return ["boosts", Number(entry) / BOOST_MS];
    return [key, key === "organelles" ? older : key === "evolutions" ? evolutions : entry];
  });
  return withoutFoeAt({ version: 11, ...Object.fromEntries(kept) });
}

/**
 * Ce qui doit rester identique quand les naissances se rattrapent par lots : la sauvegarde
 * entière, tous les autres événements dans leur ordre, et le nombre de naissances.
 */
function digest(step: Step): string {
  // Les coffres de héros des tâches du jour (ADR 0135) n'existaient pas quand l'empreinte a été figée.
  const others = step.events.filter(
    (event) => event.type !== "troopBorn" && event.type !== "heroChestsEarned",
  );
  const total = step.events.reduce(
    (sum, event) => sum + (event.type === "troopBorn" ? (event.count ?? 1) : 0),
    0,
  );
  const hex = (text: string): string => fingerprint(text).toString(16).padStart(8, "0");
  return `${hex(asVersion11(step.state))} ${hex(withoutFoeAt(others))} ${String(total)}`;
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

/**
 * Les empreintes ci-dessous ont été refaites quatre fois, le 19/12/2026 (ADR 0135, 0141, 0145).
 * - Pour l'ADR 0145 : les recherches à vingt niveaux, les coffres à deux heures de production,
 *   la charge des Porteuses et le prix d'une traversée changent ce que la cellule produit et paie
 *   pendant l'absence. Avec les chiffres d'avant, le code redonne exactement les empreintes d'avant.
 * - Pour l'ADR 0141 : 17 des 60 empreintes de `richAbsences` changent avec les rangs 6 à 12 à
 *   +65 %, Enzymes à +6 % et Sobriété à −3 % par niveau, et la réserve de départ. Avec les chiffres
 *   d'avant, le code de l'ADR 0141 redonne exactement les empreintes d'avant.
 * - Pour les cinq tâches du jour : le tirage des quêtes change la sauvegarde. Avec trois tâches,
 *   elles redonnaient exactement celles d'avant : le rattrapage des naissances n'avait pas changé.
 * - Pour le retrait de l'Emballeur et de l'Estomac : 17 des 60 empreintes de `richAbsences`
 *   changent avec les nouveaux chiffres de `balance.ts` (protéines des prédateurs, prix et durées
 *   des rangs), qui changent ce que la cellule produit et paie pendant l'absence.
 * La propriété plus bas tient toujours : rattraper en une fois ou naissance par naissance donne
 * exactement le même état.
 */
describe("rattraper les naissances : le résultat d'avant, figé", () => {
  it(
    "des absences tirées au sort donnent exactement l'état calculé naissance par naissance",
    () => {
      const cases = fc.sample(absences, { seed: 27, numRuns: 48 });
      expect(cases.map((absence) => digest(caught(absence)))).toMatchInlineSnapshot(`
        [
          "f91b3d26 41e5d40f 0",
          "26ccdb1f 25437a5f 10",
          "9ac30178 741638a5 17",
          "586fedb5 04535626 2992",
          "d8657458 741638a5 0",
          "56739d32 741638a5 93",
          "f9cf7a39 dfca437c 2935",
          "f2a8d8d9 741638a5 0",
          "0b541e6f d592ef64 2",
          "49b107eb 741638a5 0",
          "3490e59f 213c5e55 2996",
          "afa11a19 dc2f77a4 966",
          "eaee49ff 720d32ab 1",
          "dde78615 a5870336 2775",
          "63f12830 636eca5d 430",
          "668af592 741638a5 4",
          "e2692c2b 741638a5 226",
          "700baee5 741638a5 315",
          "3f584934 741638a5 2",
          "6189ca53 741638a5 32",
          "9006d455 195f989b 2565",
          "9553c567 3bce087e 2625",
          "84e57a78 d444af4d 2993",
          "393d3d15 741638a5 0",
          "88112131 741638a5 67",
          "170fbb96 741638a5 134",
          "e3f770d6 1e79f946 2146",
          "5a890667 741638a5 37",
          "ddb32efc 9cad0ff2 195",
          "f327d069 741638a5 144",
          "75742c79 741638a5 194",
          "7a46f9ab e861e92e 6",
          "96504634 84ae39de 1798",
          "9d707a58 20bc917b 2996",
          "3dbdffc3 407f1652 2",
          "9026124c b5316204 1479",
          "a776a782 330c21cb 204",
          "f93fb0d6 30819b25 10",
          "83e41bb7 9d5f804a 2869",
          "72c6e097 741638a5 123",
          "e86fd82d f682749b 2345",
          "eb6fdb82 741638a5 116",
          "c9acef38 741638a5 0",
          "05df000a 2bea76c3 1070",
          "4e85b915 099dedbd 2741",
          "4b6ec18b 741638a5 190",
          "f019aeb9 741638a5 0",
          "14c1d596 741638a5 23",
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
            "8957ecfa 9f47dfa3 280",
            "c6c48616 43c76931 1079",
            "939735cc 3aace7e2 1417",
            "c8c01309 9fc56033 2",
            "1233b71d 5c37f011 482",
            "4db3a18d 741638a5 94",
            "00698b79 fe257a55 1137",
            "504279b1 d9df505c 2",
            "f7213c7f feeb2dd9 4",
            "2891a0ad dcbb7d2d 565",
            "e941b8db 46b40257 1179",
            "f943f382 741638a5 138",
            "af583889 dc6f9cee 1",
            "f3899064 bbce7b0c 7",
            "9d3260e3 0972338b 364",
            "d3074483 3e69e6ba 0",
            "d8aecf8d 710af630 0",
            "1269419e 84413d9b 579",
            "3bc37448 3bf2849c 312",
            "00c29e2a 3a9be9b3 1326",
            "aed99731 dc772db5 963",
            "fd865456 e50a3a94 9",
            "041d7bb9 91b3db9a 1187",
            "18da1823 e0e390c3 1385",
            "fe482c11 741638a5 855",
            "22e6e398 741638a5 5",
            "7aec5a3d 703253cf 1493",
            "da1b407c f78ef748 1232",
            "a7da7621 741638a5 0",
            "30f183dc 5fb5bdee 5",
            "cb6640ed 44e9f7f5 583",
            "f064eebf 741638a5 344",
            "c374dcfd 0b67c49f 1061",
            "2ecff784 954fa0cb 2",
            "03862676 eed42f92 1079",
            "f35a7bdf 58fb8142 5",
            "046a421f 37df70cd 749",
            "3c07816c 5c5f3fd1 995",
            "a336fd96 35310218 1",
            "cbb683b0 741638a5 0",
            "d5cfed0b 11db47af 556",
            "48d6f544 741638a5 0",
            "73eaff10 0b046dab 10",
            "f2c38051 741638a5 0",
            "dcb27f1b 741638a5 9",
            "782ed029 8b64c6a0 760",
            "d24dc0ef add8a245 567",
            "2e693f5d 794a05bf 1490",
            "57b4afac df91e6f9 710",
            "eb70bac3 f01ba297 101",
            "3f42ad39 ea1a4be5 69",
            "9a5ce399 741638a5 183",
            "1ec1f235 9af61672 1105",
            "53ce5f3b e6943bf2 134",
            "30fd0ec6 fb41bc0d 1014",
            "ab715f6c 3035e8f3 3",
            "55b209b1 741638a5 0",
            "b3e83914 b7f84cf7 523",
            "ec1302c0 5aee797f 1084",
            "8b1d6371 071a0d32 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"3fcde8ed 741638a5 156"`);
  });
});
