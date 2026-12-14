import {
  MICRO,
  applyOrder,
  createPlayer,
  partyOf,
  trainMs,
  troopCarry,
  troopUpkeepPerHour,
  upkeepRate,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, PREY_KINDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  birthLines,
  birthUpkeepLine,
  geneMissingText,
  birthsWaiting,
  pickTroop,
  sendBirths,
  splitTroops,
  strongLabel,
  troopSheet,
  troopsAlive,
  unfoldClosed,
  upkeepLabel,
  upkeepPerHour,
} from "./centrosome";
import { countGesturesOn, pendingGestures } from "./gestures";
import { formatDuration, formatPerHour } from "./text";

/** Un rangement en mémoire, pour lire les gestes comptés. */
function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

const ZONE = "Europe/Paris";
// Le lundi 7 décembre 2026, 10 h 00 à Paris.
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const SEASON = NOW - 5 * 86_400_000;

function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    organelles: { ...base.organelles, mitochondrion: 4, nursery: 2, nucleus: 3 },
    resources: { sugar: 50_000 * MICRO, bricks: 50_000 * MICRO, proteins: 0 },
    troops: partyOf({ hunter: 10, swift: 2 }),
  };
}

function ordered(state: PlayerState, orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  }, state);
}

describe("le Centrosome : ce qu'on a, ce qui naît", () => {
  it("l'entretien se lit par heure : le même que celui du moteur", () => {
    const state = player();
    expect(upkeepPerHour(state)).toBe(upkeepRate(state) * 3_600_000);
    expect(upkeepPerHour(state)).toBeGreaterThan(0);
    expect(formatPerHour(upkeepPerHour(state), "fr")).toMatch(/^\d/);
  });

  it("les cellules vivantes et celles qui vont naître se comptent à part", () => {
    const state = ordered(player(), [
      { type: "trainTroop", troop: "hunter", count: 3 },
      { type: "trainTroop", troop: "armored", count: 2 },
    ]);
    expect(birthsWaiting(state)).toBe(5);
    expect(troopsAlive(state)).toBe(12);
  });

  it("chaque lot dit le temps qui reste et son heure de fin ; le premier naît", () => {
    const state = ordered(player(), [
      { type: "trainTroop", troop: "hunter", count: 2 },
      { type: "trainTroop", troop: "swift", count: 1 },
    ]);
    const lines = birthLines(state, "fr", ZONE);
    expect(lines.map((line) => [line.troop, line.count, line.running])).toEqual([
      ["hunter", 2, true],
      ["swift", 1, false],
    ]);
    const hunter = trainMs(state, "hunter");
    const swift = trainMs(state, "swift");
    expect(lines[0]?.holes.d).toBe(formatDuration(2 * hunter, "fr"));
    expect(lines[1]?.holes.d).toBe(formatDuration(2 * hunter + swift, "fr"));
    expect(lines[0]?.holes.at).toBe("10:00");
    expect(birthLines(player(), "fr")).toEqual([]);
  });

  it("au-delà d'une heure, le temps qui reste se lit en heures", () => {
    const state = ordered(player(), [{ type: "trainTroop", troop: "hunter", count: 400 }]);
    expect(birthLines(state, "fr", ZONE)[0]?.holes.d).toMatch(/^\d+ h \d{2}$/);
  });
});

describe("la fiche d'une cellule fille", () => {
  it("attaque, défense, ce qu'elle porte, ce qu'elle mange seule par heure, le temps de naître", () => {
    const state = player();
    const sheet = troopSheet(state, "carrier");
    const data = BALANCE.troops.carrier;
    expect(sheet).toMatchObject({
      attack: data.power,
      defense: data.defense,
      carry: troopCarry(state, "carrier"),
      birthMs: trainMs(state, "carrier"),
      strong: null,
    });
    expect(troopSheet(state, "hunter").strong).toBe("soft");
    // Ce qu'elle porte : la charge du pillage, en millionièmes, bonus de charge compris (ici, le
    // Noyau), pas le coefficient brut.
    expect(sheet.carry).toBeGreaterThan(data.carry * BALANCE.rivals.raid.carryPerCell * MICRO);
    const harpoon = troopSheet({ ...state, mutations: ["harpoon"] }, "carrier");
    expect(harpoon.carry).toBeGreaterThan(sheet.carry);
    // Une seule cellule de rang 1 mange l'entretien d'une part, à l'heure, sans l'arrondi à la
    // milliseconde que le moteur fait sur le total.
    const alone = upkeepRate({ ...state, troops: partyOf({ hunter: 1 }) }) * 3_600_000;
    expect(troopSheet(state, "hunter").eatsPerHour).toBeGreaterThanOrEqual(alone);
    expect(troopSheet(state, "hunter").eatsPerHour).toBeLessThan(alone + 3_600_000);
    expect(sheet.eatsPerHour).toBe(data.upkeep * troopSheet(state, "hunter").eatsPerHour);
  });

  it("les cellules fermées vont à part, dans l'ordre de la liste", () => {
    const open = new Set(["hunter", "swift"]);
    expect(splitTroops(["hunter", "toxic", "swift", "scout"], (troop) => open.has(troop))).toEqual({
      open: ["hunter", "swift"],
      closed: ["toxic", "scout"],
    });
  });
});

describe("faire naître depuis le Centrosome (sendBirths)", () => {
  const hunters = (count: number): Order => ({ type: "trainTroop", troop: "hunter", count });

  it("envoie l'ordre de faire naître, sans compter de geste quand rien ne naît", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = player();
    expect(state.training).toBeNull();
    sendBirths(state, "hunter", 3, (order) => sent.push(order));
    expect(sent).toEqual([hunters(3)]);
    expect(pendingGestures(shelf)).toEqual({});
  });

  it("derrière une naissance en cours, l'ordre part aussi et le geste `birthQueued` est compté (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = ordered(player(), [hunters(2)]);
    expect(state.training).not.toBeNull();
    sendBirths(state, "hunter", 1, (order) => sent.push(order));
    expect(sent).toEqual([hunters(1)]);
    expect(pendingGestures(shelf)).toEqual({ birthQueued: 1 });
  });

  it("des naissances que la production ne nourrirait plus comptent `birthsOutrun` (ADR 0103)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    sendBirths(player(), "hunter", 5000, () => undefined);
    expect(pendingGestures(shelf)).toEqual({ birthsOutrun: 1 });
  });
});

describe("ce qu'ajoute une naissance à l'entretien, vu avant de la lancer (ADR 0103)", () => {
  it("« +… / h » : ce qu'un chasseur mange, réductions comprises, dans les deux langues", () => {
    const state = player();
    const one = formatPerHour(troopUpkeepPerHour(state, "hunter"), "fr");
    expect(birthUpkeepLine(state, "hunter", 1, "fr")).toEqual({
      text: `+${one} / h`,
      outruns: false,
    });
    expect(birthUpkeepLine(state, "hunter", 2, "en").text).toMatch(/^\+\d+ \/ h$/);
  });

  it("trop de naissances pour la production : il le dit", () => {
    expect(birthUpkeepLine(player(), "hunter", 5000, "fr").outruns).toBe(true);
  });
});

describe("les gestes du Centrosome sont comptés (règle C-17)", () => {
  it("déplier les cellules fermées compte `lockedTroops` ; les replier ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    expect(unfoldClosed(false)).toBe(true);
    expect(unfoldClosed(true)).toBe(false);
    expect(pendingGestures(shelf)).toEqual({ lockedTroops: 1 });
  });

  it("toucher une ligne choisit sa cellule fille et compte `troopSheet`", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const chosen: TroopId[] = [];
    pickTroop("swift", (troop) => chosen.push(troop));
    expect(chosen).toEqual(["swift"]);
    expect(pendingGestures(shelf)).toEqual({ troopSheet: 1 });
  });
});

describe("contre quelle proie une cellule fille frappe plus fort", () => {
  it("le multiplicateur vient de l'équilibrage, dans les deux langues (règle B-24)", () => {
    const times = String(BALANCE.hunt.strongMultiplier);
    for (const lang of ["fr", "en"] as const) {
      for (const kind of PREY_KINDS) {
        const label = strongLabel(kind, lang);
        expect(label.startsWith(`×${times} `)).toBe(true);
        expect(label).not.toContain("{n}");
      }
    }
  });
});

describe("l'entretien en tête du Centrosome (upkeepLabel)", () => {
  it("sans cellule fille, rien ne se mange : « 0 / h », sans signe moins", () => {
    const state = { ...player(), troops: partyOf() };
    expect(upkeepLabel(state, "fr")).toBe("0 / h");
    expect(upkeepLabel(state, "en")).toBe("0 / h");
  });

  it("avec des cellules filles, ce qu'elles mangent par heure, précédé du signe moins", () => {
    const state = player();
    const perHour = formatPerHour(upkeepPerHour(state), "fr");
    expect(upkeepLabel(state, "fr")).toBe(`−${perHour} / h`);
  });
});

describe("ce qui manque pour faire naître une cellule fille fermée (G-35 : jamais « gène(s) »)", () => {
  it("dit « 1 gène » au singulier et « 2 gènes » au pluriel, en français", () => {
    expect(geneMissingText(1, "predation", "fr")).toBe("Il manque 1 gène\u00A0: Prédation");
    expect(geneMissingText(2, "predation", "fr")).toBe("Il manque 2 gènes\u00A0: Prédation");
  });

  it("et en anglais", () => {
    expect(geneMissingText(1, "predation", "en")).toMatch(/^1 gene missing: /);
    expect(geneMissingText(3, "predation", "en")).toMatch(/^3 genes missing: /);
  });
});
