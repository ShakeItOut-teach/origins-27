import { MICRO, closedRanks, createPlayer, maxTrainable, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  byLevel,
  centrosomeSheetLegend,
  helpItems,
  lotCount,
  sendLot,
  touchClosed,
} from "./centrosomeView";
import { sheetShownFor } from "./sheetLegend";
import { troopLook } from "./glyphsTroops";
import { countGesturesOn, pendingGestures } from "./gestures";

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

const T0 = 1_800_000_000_000;

function player(tier: number, sugar = 50_000): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    troopRank: 1,
    organelles: { ...base.organelles, mitochondrion: 4, nursery: 2, nucleus: 3 },
    resources: { sugar: sugar * MICRO, bricks: 50_000 * MICRO, proteins: 50_000 * MICRO },
    troops: partyOf({ hunter: 10 }),
  };
}

describe("l'ordre des cellules filles au Centrosome (byLevel, ADR 0131)", () => {
  it("du niveau 1 au niveau 5 ; à niveau égal, l'ordre du jeu", () => {
    const sorted = byLevel([...TROOP_IDS].reverse());
    const levels = sorted.map((id) => troopLook(id).rank);
    expect(levels).toEqual([...levels].sort((one, other) => one - other));
    const ones = byLevel(TROOP_IDS).filter((id) => troopLook(id).rank === 1);
    expect(ones).toEqual(TROOP_IDS.filter((id) => troopLook(id).rank === 1));
  });
});

describe("les lots de la barre du bas (ADR 0131)", () => {
  it("+1, +10, +100 font naître autant ; « Max », ce que le moteur permet, au moins une", () => {
    const state = player(4);
    expect(lotCount(state, "hunter", 1)).toBe(1);
    expect(lotCount(state, "hunter", 100)).toBe(100);
    expect(lotCount(state, "hunter", "max")).toBe(maxTrainable(state, "hunter"));
    const poor = player(4, 0);
    expect(maxTrainable(poor, "hunter")).toBe(0);
    expect(lotCount(poor, "hunter", "max")).toBe(1);
  });

  it("un lot lancé envoie l'ordre et compte son geste ; +1 n'a pas de geste à lui", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = player(4);
    sendLot(state, "hunter", 1, (order) => sent.push(order));
    sendLot(state, "hunter", 10, (order) => sent.push(order));
    sendLot(state, "hunter", 100, (order) => sent.push(order));
    sendLot(state, "hunter", "max", (order) => sent.push(order));
    expect(sent.map((order) => (order.type === "trainTroop" ? order.count : 0))).toEqual([
      1,
      10,
      100,
      maxTrainable(state, "hunter"),
    ]);
    // Ce joueur ne produit pas assez pour nourrir cent cellules de plus : ses gros lots comptent
    // aussi `birthsOutrun` (ADR 0103), que `sendBirths` compte déjà et que l'on met à part ici.
    const { birthsOutrun, ...lots } = pendingGestures(shelf);
    expect(birthsOutrun).toBeGreaterThan(0);
    expect(lots).toEqual({ birthLotTen: 1, birthLotHundred: 1, birthLotMax: 1 });
  });
});

describe("une cellule fille fermée touchée (ADR 0131, C-17)", () => {
  it("le toucher est compté (`lockedTroops`)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    touchClosed();
    expect(pendingGestures(shelf)).toEqual({ lockedTroops: 1 });
  });
});

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("au palier des cellules filles : ni défense, ni cadenas", () => {
    const items = helpItems(player(4));
    expect(items).toEqual(["head", "upkeep", "owned", "attack", "birth", "cost", "pick"]);
  });

  it("les rivaux ouverts : la défense ; la recherche des niveaux ouverte : le cadenas", () => {
    expect(helpItems(player(5))).toContain("defense");
    expect(helpItems(player(5))).not.toContain("closed");
    const eight = player(8);
    expect(closedRanks(eight).length).toBeGreaterThan(0);
    expect(helpItems(eight)).toEqual([
      "head",
      "upkeep",
      "owned",
      "attack",
      "defense",
      "birth",
      "cost",
      "pick",
      "closed",
    ]);
    // Tous les niveaux acquis : plus rien sous cadenas, l'aide n'en parle plus.
    expect(helpItems({ ...eight, troopRank: 5 })).not.toContain("closed");
  });
});

describe("l'unique « ? » du Centrosome bâti nomme aussi sa partie organite (G-60)", () => {
  it("le niveau, le prix de montée et sa durée ; pas l'ATP, déjà nommé par l'armée", () => {
    const state = player(8);
    const shown = sheetShownFor(state, "nursery");
    const ids = centrosomeSheetLegend(state, "fr").map((entry) => entry.id);
    expect(shown).toEqual({ level: true, offer: true, capped: false });
    expect(ids).toEqual(expect.arrayContaining(["level", "time"]));
    expect(ids).not.toContain("sugar");
  });

  it("ce que la fiche montre, décidé comme elle : sans organite bâti, pas de niveau", () => {
    const bare = player(8);
    const none = { ...bare, organelles: { ...bare.organelles, nursery: 0 } };
    expect(sheetShownFor(none, "nursery").level).toBe(false);
    expect(sheetShownFor(none, "nursery").capped).toBe(false);
  });
});
