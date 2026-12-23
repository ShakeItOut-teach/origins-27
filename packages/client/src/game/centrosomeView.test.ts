import { MICRO, applyOrder, closedRanks, createPlayer, maxTrainable, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TRAIN_COUNT_MAX } from "@o27/data";
import type { Order } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  ONE_BIRTH,
  birthMax,
  centrosomeSheetLegend,
  helpItems,
  sendAsked,
  touchClosed,
  turnFold,
} from "./centrosomeView";
import { sheetShownFor } from "./sheetLegend";
import { countGesturesOn, pendingGestures } from "./gestures";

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

describe("le nombre demandé, envoyé en un ordre", () => {
  it("« Max » vaut ce que le moteur permet, zéro quand rien n'est payable", () => {
    const state = player(4);
    expect(birthMax(state, "hunter")).toBe(maxTrainable(state, "hunter"));
    expect(birthMax(player(4, 0), "hunter")).toBe(0);
  });

  it("de quoi en payer une seule : Max vaut 1", () => {
    const price = BALANCE.troops.hunter.cost.sugar;
    const state = player(4, price);
    expect(maxTrainable(state, "hunter")).toBe(0);
    expect(birthMax(state, "hunter")).toBe(1);
    expect(birthMax(player(4, price - 1), "hunter")).toBe(0);
  });

  it("« Max » ne dépasse jamais la borne d'un ordre", () => {
    expect(birthMax(player(4, 1e9), "hunter")).toBeLessThanOrEqual(TRAIN_COUNT_MAX);
  });

  it("un seul ordre, et le geste dit d'où vient le nombre ; une seule n'a pas de geste à elle", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = player(4);
    sendAsked(state, "hunter", ONE_BIRTH, (order) => sent.push(order));
    expect(pendingGestures(shelf)).toEqual({});
    sendAsked(state, "hunter", { text: "37", by: "typed" }, (order) => sent.push(order));
    sendAsked(state, "hunter", { text: "52", by: "max" }, (order) => sent.push(order));
    expect(sent).toEqual(
      [1, 37, 52].map((count) => ({ type: "trainTroop", troop: "hunter", count })),
    );
    expect(pendingGestures(shelf)).toMatchObject({ birthTyped: 1, birthLotMax: 1 });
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

describe("les anciennes, montrées d'un toucher (C-17)", () => {
  it("les montrer compte `oldTroops` ; les ranger ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const said: boolean[] = [];
    turnFold(false, "oldTroops", (open) => said.push(open));
    turnFold(true, "oldTroops", (open) => said.push(open));
    expect(said).toEqual([true, false]);
    expect(pendingGestures(shelf)).toEqual({ oldTroops: 1 });
  });
});

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("au palier des cellules filles : ni défense, ni cadenas", () => {
    const items = helpItems(player(4), null, false);
    expect(items).toEqual(["head", "upkeep", "owned", "attack", "birth", "cost", "pick"]);
  });

  it("les rivaux ouverts : la défense ; la recherche des niveaux ouverte : le cadenas", () => {
    expect(helpItems(player(5), null, false)).toContain("defense");
    expect(helpItems(player(5), null, false)).not.toContain("closed");
    const eight = player(8);
    expect(closedRanks(eight).length).toBeGreaterThan(0);
    expect(helpItems(eight, null, false)).toEqual([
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
    expect(helpItems({ ...eight, troopRank: 5 }, null, false)).not.toContain("closed");
  });
});

describe("l'aide suit ce que l'écran montre", () => {
  it("la cellule choisie dit son rôle, si elle en a un ; les anciennes, si elles sont là", () => {
    expect(helpItems(player(8), "hunter", false)).not.toContain("role");
    expect(helpItems(player(8), "carrier", false)).toContain("role");
    expect(helpItems(player(8), null, true)).toContain("old");
    expect(helpItems(player(8), null, false)).not.toContain("old");
  });

  it("la file se nomme quand un lot attend, jamais avant", () => {
    const births = (state: PlayerState, troop: "hunter" | "swift"): PlayerState => {
      const step = applyOrder(state, { type: "trainTroop", troop, count: 2 }, state.now);
      if (!step.ok) throw new Error(step.error);
      return step.state;
    };
    const ids = (state: PlayerState) => centrosomeSheetLegend(state, "fr").map(({ id }) => id);
    const one = births(player(8), "hunter");
    expect(ids(player(8))).not.toContain("queue");
    expect(ids(one)).not.toContain("queue");
    const two = births(one, "swift");
    expect(ids(two)).toContain("queue");
    expect(new Set(ids(two)).size).toBe(ids(two).length);
  });

  it("sans aucune cellule fille : rien sur un total qui n'est pas montré", () => {
    const none = { ...player(4), troops: partyOf({}) };
    expect(helpItems(none, null, false)).toEqual(["upkeep", "attack", "birth", "cost", "pick"]);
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
