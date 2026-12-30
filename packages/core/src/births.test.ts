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
          "bd93f5c9 5c7b6f31 0",
          "b2f36f11 c0dc3a3e 10",
          "fb370368 741638a5 17",
          "0af95f34 eed76395 2992",
          "109a070c 741638a5 0",
          "a458d6f2 741638a5 93",
          "ec1942a4 dfca437c 2935",
          "b6b17cfa 741638a5 0",
          "ebde21bd d592ef64 2",
          "8677a969 741638a5 0",
          "5f12dfeb 0f59dd5a 2996",
          "72fd44f0 386cfd44 966",
          "9a01a30e 8096f128 1",
          "5e85e81a bea2b7e1 2775",
          "f94536f8 636eca5d 430",
          "6c0b9083 741638a5 4",
          "fcb2124d 741638a5 226",
          "45edc239 741638a5 315",
          "bcae2bcc 741638a5 2",
          "b55ea6c2 741638a5 32",
          "bb264026 195f989b 2565",
          "0e77fc20 d0b9fec5 2625",
          "12d1d06c 5626d39e 2993",
          "78954152 741638a5 0",
          "df3126d2 741638a5 67",
          "bbb24b14 741638a5 134",
          "96532c78 19a9543a 2146",
          "f2348b3f 741638a5 37",
          "7ca1fbca 2fcf41e3 195",
          "b032b6cd 741638a5 144",
          "491d66d7 741638a5 194",
          "cf905872 3c219dea 6",
          "70990d5c b2848be4 1798",
          "ef01c0ca e520275d 2996",
          "47c44828 d7712609 2",
          "3cbae924 b5316204 1479",
          "5a8600e0 330c21cb 204",
          "16595f24 42bc70db 10",
          "16ff54cc d25ed62f 2869",
          "acb8c231 741638a5 123",
          "9f812ed7 f682749b 2345",
          "051d2d8b 741638a5 116",
          "94d12f56 741638a5 0",
          "cf80c1d4 95a85a10 1070",
          "4042339e e9e10526 2741",
          "0f3fdc00 741638a5 190",
          "697ae480 741638a5 0",
          "d38ef8aa 741638a5 23",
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
            "51c90cd6 3bae2e78 280",
            "c9a0e370 4b71e8b6 1079",
            "c9853595 716fd4f5 1417",
            "3d45de88 99288f20 2",
            "ab219ece 5cd1a58f 482",
            "136a7ca2 741638a5 94",
            "7100c241 2326c2eb 1137",
            "e89059f6 31d806a2 2",
            "a35217d1 feeb2dd9 4",
            "b44ebce7 68bc1618 565",
            "bad5583b ba5a28f4 1179",
            "4ea1670b 741638a5 138",
            "d16e4bcc 173973c3 1",
            "3d119bb8 bbce7b0c 7",
            "f4807521 0972338b 364",
            "2638ca9b af124cb4 0",
            "56a178cb 25446ada 0",
            "7c250c17 84413d9b 579",
            "70107251 3bf2849c 312",
            "5fc2f0ed 56a08b9b 1326",
            "b8cfde0c 8bff46a2 963",
            "fbe7f88f e50a3a94 9",
            "36ebfa77 0443de2b 1187",
            "84b2118e e0e390c3 1385",
            "27a8a03a 741638a5 855",
            "9d41743b 741638a5 5",
            "48f4552e d6945409 1493",
            "833813ab f3b46e20 1232",
            "2ca10515 741638a5 0",
            "f1ea7a07 7e429968 5",
            "22b2a44d 44e9f7f5 583",
            "757b9026 741638a5 344",
            "140e76bf 0b67c49f 1061",
            "650fd9cc 954fa0cb 2",
            "5672cb97 eed42f92 1079",
            "7935de58 678c9184 5",
            "a4fbe1ec 17273cc7 749",
            "da9a6fd2 f2c8e29b 995",
            "814bf144 ac40576b 1",
            "04a8da0d 741638a5 0",
            "389620a2 11db47af 556",
            "deddc2b7 741638a5 0",
            "cf230f8e 97989516 10",
            "8b14ffac 741638a5 0",
            "fcf6252b 741638a5 9",
            "5af7ec41 7bd7053a 760",
            "e7df81df a743d5fe 567",
            "c0a99bc9 794a05bf 1490",
            "e9200680 df91e6f9 710",
            "93a8410f f01ba297 101",
            "24c9a9bd ea1a4be5 69",
            "4353a4eb 741638a5 183",
            "23bb4f86 f62e70b0 1105",
            "9275f24d 070f26a8 134",
            "6523fe15 fb41bc0d 1014",
            "94788a3c 11566723 3",
            "08864b87 741638a5 0",
            "e9923dbb 6372f989 523",
            "c4b56bbb e839a352 1084",
            "94a51cb3 9de89ac7 866",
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
    expect(digest(caught(absence, extra))).toMatchInlineSnapshot(`"cfd5a889 741638a5 156"`);
  });
});
