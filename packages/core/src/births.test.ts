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

const startOf = ({ day, offsetMs }: Absence): number => SEASON + (day - 1) * DAY_MS + offsetMs;

/** Le joueur à l'instant de la commande, la file de naissances lancée. */
function ordered(absence: Absence, extra: Extra = NO_EXTRA): PlayerState {
  const start = startOf(absence);
  const base = {
    ...createPlayer(absence.seed, SEASON, start, WORLD),
    resources: { sugar: 0, bricks: 0, proteins: 0 },
    energyAt: start,
    firstHour: null,
    boostMs: 0,
    startBoostMs: 0,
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
function asVersion11(state: PlayerState, tapBudgetAt: number): string {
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
  const kept = Object.entries(rest).flatMap(([key, entry]) => {
    if (key === "boostMs") return [["boosts", Number(entry) / BOOST_MS]];
    if (key === "tier") {
      return [
        ["tier", entry],
        ["tapBudgetAt", tapBudgetAt],
      ];
    }
    return [[key, key === "organelles" ? older : key === "evolutions" ? evolutions : entry]];
  });
  return withoutFoeAt({ version: 11, ...Object.fromEntries(kept) });
}

/**
 * Ce qui doit rester identique quand les naissances se rattrapent par lots : la sauvegarde
 * entière, tous les autres événements dans leur ordre, et le nombre de naissances.
 */
function digest(step: Step, absence: Absence): string {
  // Les coffres de héros des tâches du jour (ADR 0135) n'existaient pas quand l'empreinte a été figée.
  const others = step.events.filter(
    (event) => event.type !== "troopBorn" && event.type !== "heroChestsEarned",
  );
  const total = step.events.reduce(
    (sum, event) => sum + (event.type === "troopBorn" ? (event.count ?? 1) : 0),
    0,
  );
  const hex = (text: string): string => fingerprint(text).toString(16).padStart(8, "0");
  return `${hex(asVersion11(step.state, startOf(absence) - 3000))} ${hex(withoutFoeAt(others))} ${String(total)}`;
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
      expect(cases.map((absence) => digest(caught(absence), absence))).toMatchInlineSnapshot(`
        [
          "bd93f5c9 5c7b6f31 0",
          "10aeb942 c0dc3a3e 10",
          "4e8beef2 741638a5 17",
          "7e86993c eed76395 2992",
          "ba0f2589 741638a5 0",
          "25474416 741638a5 93",
          "00117915 dfca437c 2935",
          "60d80a7a 741638a5 0",
          "4091938f d592ef64 2",
          "8677a969 741638a5 0",
          "6642b782 0f59dd5a 2996",
          "72fd44f0 386cfd44 966",
          "9948ad04 8096f128 1",
          "b0d6a0be 518d1659 2775",
          "f94536f8 636eca5d 430",
          "6d295291 741638a5 4",
          "faf2e4ad 741638a5 226",
          "890eb22b 741638a5 315",
          "48e7fbbe 741638a5 2",
          "aacc86e4 741638a5 32",
          "0dd6df3c 195f989b 2565",
          "690c5b40 d0b9fec5 2625",
          "12d1d06c 5626d39e 2993",
          "92b2a2aa 741638a5 0",
          "6c28172e 741638a5 67",
          "458c862d 741638a5 134",
          "96532c78 19a9543a 2146",
          "e8c5abd8 741638a5 37",
          "f5418ba6 2fcf41e3 195",
          "adb4f5bf 741638a5 144",
          "9b26996b 741638a5 194",
          "e6014389 3c219dea 6",
          "98f6eb01 b2848be4 1798",
          "ef01c0ca e520275d 2996",
          "38a532f4 d7712609 2",
          "e05c2708 b5316204 1479",
          "aba95888 330c21cb 204",
          "e167ebad 42bc70db 10",
          "a8630227 d25ed62f 2869",
          "9d9452f1 741638a5 123",
          "06925372 32902398 2345",
          "051d2d8b 741638a5 116",
          "9d1e7791 741638a5 0",
          "b664e8ea 95a85a10 1070",
          "4042339e e9e10526 2741",
          "2b414fe2 741638a5 190",
          "697ae480 741638a5 0",
          "4edc67ed 741638a5 23",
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
          expect(digest(caught(absence), absence)).toBe(digest(oneByOne(absence), absence));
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
      expect(cases.map(([absence, extra]) => digest(caught(absence, extra), absence)))
        .toMatchInlineSnapshot(`
          [
            "efe204de 23554d2b 280",
            "e0985274 b95a1032 1079",
            "cbbbfe3e 716fd4f5 1417",
            "43b2a952 7a594304 2",
            "ab219ece 5cd1a58f 482",
            "accbaf1d 741638a5 94",
            "d0ad9412 2e5b4a78 1137",
            "e89059f6 31d806a2 2",
            "13ced692 17fb1c39 4",
            "d6a87112 8bd6f918 565",
            "2595da32 2751a609 1179",
            "a31b54b1 741638a5 138",
            "9eec07e9 7b6bfc85 1",
            "60deffb6 4bf4dd25 7",
            "34964f23 d0ea9ce3 364",
            "b7552b3e af124cb4 0",
            "d44fe52e 25446ada 0",
            "0210342a 84413d9b 579",
            "70107251 3bf2849c 312",
            "103a7436 803aaf94 1326",
            "6750a08d 72704974 963",
            "1edf0d0e e50a3a94 9",
            "cf3b4993 137c5463 1187",
            "234b0adc ea97de5a 1385",
            "10b71cb7 741638a5 855",
            "45d9ffa4 741638a5 5",
            "ce1f70e0 6b1e6d25 1493",
            "833813ab f3b46e20 1232",
            "8f769b5c 741638a5 0",
            "0703414c aec7994c 5",
            "773986d3 ed741f7c 583",
            "58b7688f 741638a5 344",
            "f0e52e62 87ec77e8 1061",
            "f38dfaa6 c8440864 2",
            "f8a9003b eed42f92 1079",
            "fcb218ff 678c9184 5",
            "4d5e0933 ad97c10b 749",
            "ab110901 3b79539f 995",
            "77009af4 37a184ab 1",
            "04a8da0d 741638a5 0",
            "70f8c231 57e090d0 556",
            "95615297 741638a5 0",
            "065e1794 97989516 10",
            "8e978e9e 741638a5 0",
            "37bbd084 741638a5 9",
            "aa60a373 df8b2baa 760",
            "bb9268a6 e9b7a45b 567",
            "74e9e3ae 27eab1d7 1490",
            "c60b67f6 df91e6f9 710",
            "860ef79b 16543c77 101",
            "58056c13 e71c67d6 69",
            "2928916a 741638a5 183",
            "fcc180d0 d71cedaf 1105",
            "379c7e2d acab7e14 134",
            "6b80c9e2 fb41bc0d 1014",
            "410e54d0 7312e037 3",
            "01be298a 741638a5 0",
            "6363096f 6372f989 523",
            "8b5d1da3 b51ea57e 1084",
            "63e65970 9d8ef36e 866",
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
          expect(digest(caught(absence, extra), absence)).toBe(
            digest(oneByOne(absence, extra), absence),
          );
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
    expect(digest(caught(absence, extra), absence)).toMatchInlineSnapshot(
      `"3086ceab 741638a5 156"`,
    );
  });
});
