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
          "75dd6216 5c7b6f31 0",
          "8861be52 c0dc3a3e 10",
          "5d18df13 741638a5 17",
          "f4fc825f eed76395 2992",
          "619f07a3 741638a5 0",
          "6e2e2ef5 741638a5 93",
          "e5dac7bf dfca437c 2935",
          "b776f2a3 741638a5 0",
          "e82349c2 d592ef64 2",
          "8677a969 741638a5 0",
          "35aec95c 0f59dd5a 2996",
          "a4d547dd 386cfd44 966",
          "6ba703e9 8096f128 1",
          "2de28f05 bea2b7e1 2775",
          "715abd0f 636eca5d 430",
          "b168d436 741638a5 4",
          "8b7621f0 741638a5 226",
          "853e53f4 741638a5 315",
          "7668a24d 741638a5 2",
          "32cf1a31 741638a5 32",
          "99f7c171 195f989b 2565",
          "4c4daa75 d0b9fec5 2625",
          "f01ae56f 5626d39e 2993",
          "b171b851 741638a5 0",
          "3d0536fb 741638a5 67",
          "f20e3edb 741638a5 134",
          "66846749 19a9543a 2146",
          "64a0c2cc 741638a5 37",
          "3a15d2ed 2fcf41e3 195",
          "ca6e0f4e 741638a5 144",
          "0bef2fbc 741638a5 194",
          "d93ad4b1 3c219dea 6",
          "5db2e891 b2848be4 1798",
          "284ba64f e520275d 2996",
          "a9f65cd5 d7712609 2",
          "e9635e4d b5316204 1479",
          "91f1ba73 330c21cb 204",
          "7e416e6d 42bc70db 10",
          "e4b875a5 d25ed62f 2869",
          "507e3e10 741638a5 123",
          "2e1db0b8 f682749b 2345",
          "83031ff4 741638a5 116",
          "0d78209f 741638a5 0",
          "966d5547 95a85a10 1070",
          "7abe2a4d e9e10526 2741",
          "b9de1143 741638a5 190",
          "2f423cf3 741638a5 0",
          "156b6a0d 741638a5 23",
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
            "b2b442b3 3bae2e78 280",
            "1d036e4b 4b71e8b6 1079",
            "98fb0b46 716fd4f5 1417",
            "d030fd9d 99288f20 2",
            "17e126b5 5cd1a58f 482",
            "4a5b12ff 741638a5 94",
            "d785355c 2326c2eb 1137",
            "237c3305 31d806a2 2",
            "5771ddd0 feeb2dd9 4",
            "6399c612 68bc1618 565",
            "06105db2 ba5a28f4 1179",
            "eaa82c36 741638a5 138",
            "97aebcef 173973c3 1",
            "d5252c85 bbce7b0c 7",
            "7754ceba 0972338b 364",
            "8859dc12 af124cb4 0",
            "4282a070 25446ada 0",
            "31f3c65c 84413d9b 579",
            "886b7c0c 3bf2849c 312",
            "8f3cc960 56a08b9b 1326",
            "47b3a393 8bff46a2 963",
            "66f88352 e50a3a94 9",
            "5465b202 0443de2b 1187",
            "47a69747 e0e390c3 1385",
            "ba6f8e45 741638a5 855",
            "26e01cb6 741638a5 5",
            "2062d209 d6945409 1493",
            "07c9dd38 f3b46e20 1232",
            "3ee94416 741638a5 0",
            "d21e4540 7e429968 5",
            "b2373164 44e9f7f5 583",
            "fa0a15a5 741638a5 344",
            "e041d5cc 0b67c49f 1061",
            "791781af 954fa0cb 2",
            "3e2ca9de eed42f92 1079",
            "e98ab9eb 678c9184 5",
            "3a986a23 17273cc7 749",
            "6b7c2869 f2c8e29b 995",
            "13d2bf65 ac40576b 1",
            "6a3ab288 741638a5 0",
            "731bc107 11db47af 556",
            "45b016d4 741638a5 0",
            "44e0427d 97989516 10",
            "5e3746b5 741638a5 0",
            "b99fffb0 741638a5 9",
            "b11c7ae4 7bd7053a 760",
            "76190588 a743d5fe 567",
            "03990f1a 794a05bf 1490",
            "84e60fe3 df91e6f9 710",
            "fbcc4ce4 f01ba297 101",
            "cb944802 ea1a4be5 69",
            "baf92f24 741638a5 183",
            "d489bbab f62e70b0 1105",
            "75ccef94 070f26a8 134",
            "a7e7f674 fb41bc0d 1014",
            "dc48ea69 11566723 3",
            "377019ac 741638a5 0",
            "c48624d6 6372f989 523",
            "ea1bcff6 e839a352 1084",
            "5c8d4d28 9de89ac7 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"5160ce9a 741638a5 156"`);
  });
});
