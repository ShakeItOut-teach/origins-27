import { BALANCE } from "@o27/data";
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
    if (key === "foeAt" || key === "essences") return undefined;
    if (key === "energy" && typeof entry === "number") return entry / BALANCE.energy.perPoint;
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
          "4e2718db 5c7b6f31 0",
          "8ac0e1fd c0dc3a3e 10",
          "2afba38e 741638a5 17",
          "177fe8dd 2f2e9708 2992",
          "3ffe4a90 741638a5 0",
          "d2c1cf7c 741638a5 93",
          "88601090 dfca437c 2935",
          "83656c72 741638a5 0",
          "7d99a3ac d592ef64 2",
          "8677a969 741638a5 0",
          "d698ceef 0f59dd5a 2996",
          "eef8d171 4e5efa7d 966",
          "50e6e7ed 8096f128 1",
          "b4276e5b b0cbfada 2775",
          "2f45dd5c 636eca5d 430",
          "0f61d62f 741638a5 4",
          "f831d0af 741638a5 226",
          "b60e9732 741638a5 315",
          "d3a7de27 741638a5 2",
          "e633c73b 741638a5 32",
          "4d94c68d 195f989b 2565",
          "da4a303d d0b9fec5 2625",
          "d8801b02 a9effad9 2993",
          "488e05ca 741638a5 0",
          "83ac2b5c 741638a5 67",
          "c8d60195 741638a5 134",
          "37559910 19a9543a 2146",
          "f6c068fb 741638a5 37",
          "61a0385e 2fcf41e3 195",
          "4e43a5a3 741638a5 144",
          "230bf02e 741638a5 194",
          "16294b6e 3c219dea 6",
          "61a435e2 b2848be4 1798",
          "f3900be9 e520275d 2996",
          "2c79de55 f23f6440 2",
          "a93b9874 b5316204 1479",
          "4665fc36 330c21cb 204",
          "b741db70 09cdc046 10",
          "4fc3a4de d25ed62f 2869",
          "2fe70be2 741638a5 123",
          "cd76cf1c f682749b 2345",
          "3452a55f 741638a5 116",
          "0f912504 741638a5 0",
          "d7c10044 95a85a10 1070",
          "52a53b9a be2cbc39 2741",
          "db083593 741638a5 190",
          "13264900 741638a5 0",
          "6c4ac60b 741638a5 23",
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
            "94ae6f1a 3bae2e78 280",
            "26d02bd4 93ba81e6 1079",
            "c639ffa1 89ee45e7 1417",
            "52b1fca4 ae0b28da 2",
            "0ecd0c22 189470b0 482",
            "c14ec0d9 741638a5 94",
            "9a45b372 19ede040 1137",
            "02654a60 31d806a2 2",
            "120e1904 feeb2dd9 4",
            "d04cef97 4ed7a7ba 565",
            "dac87874 5d1ac095 1179",
            "c82a6c38 741638a5 138",
            "0e150271 a470eb84 1",
            "4f21805c bbce7b0c 7",
            "9aa2e3ad 0972338b 364",
            "c978f3d8 b4d9bcf3 0",
            "b9d9e9de f31aa459 0",
            "43120572 84413d9b 579",
            "09003516 3bf2849c 312",
            "e63a6392 f7851afc 1326",
            "11381b59 4b27a1a3 963",
            "4fc27000 e50a3a94 9",
            "55ebb433 1d3b13f3 1187",
            "6c125429 e0e390c3 1385",
            "f9dcd00b 741638a5 855",
            "4b7e3020 741638a5 5",
            "4195cd81 ab10d110 1493",
            "b1c16d56 f3b46e20 1232",
            "55e580d0 741638a5 0",
            "8a4b18b3 2639c678 5",
            "6938de69 44e9f7f5 583",
            "6d6fc4d3 741638a5 344",
            "1045a14f 0b67c49f 1061",
            "112f9576 954fa0cb 2",
            "b3ab4af4 eed42f92 1079",
            "5be6f77b 92b9daab 5",
            "93b12818 442a37c8 749",
            "a053d017 b1d0cf6a 995",
            "95eef0cb 6672d9e0 1",
            "4975458e 741638a5 0",
            "4a37bee9 11db47af 556",
            "9db86c85 741638a5 0",
            "00ddaf17 f352cdc7 10",
            "a68d10ab 741638a5 0",
            "2615aa97 741638a5 9",
            "5916060b ad863985 760",
            "49514e4b 7ae96e46 567",
            "391b71ba 794a05bf 1490",
            "fa1d69a1 df91e6f9 710",
            "5c1471eb f01ba297 101",
            "e1d5b154 ea1a4be5 69",
            "d277e15e 741638a5 183",
            "3f570729 d3c26d1d 1105",
            "36283d72 070f26a8 134",
            "a759e5e2 fb41bc0d 1014",
            "7a9a6a7b 11566723 3",
            "0d590d6e 741638a5 0",
            "e00a8134 6372f989 523",
            "6691ce80 4f956f63 1084",
            "0462c462 00ca5a89 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"42d9108c 741638a5 156"`);
  });
});
