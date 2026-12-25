import {
  MICRO,
  applyOrder,
  closedRanks,
  createPlayer,
  crisisRate,
  maxTrainable,
  partyOf,
  productionRate,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TRAIN_COUNT_MAX } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { armyLines } from "./army";
import {
  AS_OFFERED,
  ONE_BIRTH,
  birthCount,
  birthLimit,
  birthMax,
  centrosomeSheetLegend,
  helpItems,
  hungerMore,
  hungerNow,
  notePick,
  sendAsked,
} from "./centrosomeView";
import { levelView } from "./levelButton";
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

  it("« Max » ni le champ ne dépassent jamais la borne d'un ordre", () => {
    expect(birthLimit(player(4, 1e9), "hunter")).toBeLessThanOrEqual(TRAIN_COUNT_MAX);
    expect(birthMax(player(4, 1e9), "hunter")).toBeLessThanOrEqual(TRAIN_COUNT_MAX);
  });

  it("le nombre proposé garde une réserve ; celui qu'on tape peut aller plus loin", () => {
    const state = player(4);
    expect(birthCount(state, "hunter", AS_OFFERED)).toBe(birthMax(state, "hunter"));
    expect(birthMax(state, "hunter")).toBeLessThan(birthLimit(state, "hunter"));
    const all = { count: 1e9, by: "typed" } as const;
    expect(birthCount(state, "hunter", all)).toBe(birthLimit(state, "hunter"));
    expect(birthCount(player(4, 0), "hunter", AS_OFFERED)).toBe(1);
  });

  it("un niveau fermé ne compte qu'une cellule", () => {
    const state = { ...player(8), troopRank: 2 };
    for (const asked of [AS_OFFERED, { count: 37, by: "typed" } as const])
      expect(birthCount(state, "rotifer", asked)).toBe(1);
    expect(birthCount(state, "toxic", { count: 3, by: "typed" })).toBe(3);
  });

  it("un seul ordre, et le geste dit d'où vient le nombre", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const sent: Order[] = [];
    const state = player(4);
    for (const asked of [
      ONE_BIRTH,
      { count: 37, by: "typed" },
      { count: 12, by: "slid" },
      { count: 52, by: "offered" },
    ] as const)
      sendAsked(state, "hunter", asked, (order) => sent.push(order));
    expect(sent).toEqual(
      [1, 37, 12, 52].map((count) => ({ type: "trainTroop", troop: "hunter", count })),
    );
    expect(pendingGestures(shelf)).toMatchObject({
      birthOne: 1,
      birthTyped: 1,
      birthSlid: 1,
      birthOffered: 1,
    });
  });
});

const NOTHING = { picked: null, short: false };

describe("la faim : ce que l'armée mange, et ce que la naissance ajoute (ADR 0103)", () => {
  const perHour = (text: string | undefined): number => Number(text?.replace(/\D/g, "") ?? 0);

  it("vingt de plus mangent vingt fois ce que mange une", () => {
    const state = player(4);
    const all = perHour(hungerNow(state, "fr")?.text);
    expect(all).toBeGreaterThan(0);
    expect(perHour(hungerMore(state, "hunter", 20, "fr").text)).toBeCloseTo(2 * all, -1);
    expect(hungerMore(state, "hunter", 20, "fr").text).toMatch(/^\+\d+\u00A0\/\u00A0h$/);
  });

  it("la production ne suivrait plus : le panneau le dit avant de lancer", () => {
    const state = { ...player(4), troops: partyOf({ hunter: 1 }) };
    expect(hungerNow(state, "fr")?.short).toBe(false);
    expect(hungerMore(state, "hunter", 1, "fr").short).toBe(false);
    expect(hungerMore(state, "hunter", 1000, "fr").short).toBe(true);
  });

  it("une naissance refusée n'annonce pas la famine ; celle de l'armée reste dite", () => {
    const lots = Array.from({ length: BALANCE.training.queueSize }, () => ({
      ...{ troop: "swift" as const, count: 1, paid: player(8).resources },
    }));
    const full = (hunter: number): PlayerState => ({
      ...player(8),
      troops: partyOf({ hunter }),
      training: { troop: "swift", remaining: 1, nextAt: T0 + 1000 },
      trainingQueue: lots,
    });
    const all = [
      [full(1), "hunter", 1000],
      [{ ...player(8), troops: partyOf({ hunter: 1 }) }, "rotifer", 1000],
    ] as const;
    for (const [state, troop, count] of all) {
      expect(hungerMore(state, troop, count, "fr").short, troop).toBe(false);
      const vast = { ...state, troops: partyOf({ hunter: 9_000 }) };
      expect(hungerMore(vast, troop, count, "fr").short, troop).toBe(true);
    }
    const free = { ...full(1), training: null, trainingQueue: [] };
    expect(hungerMore(free, "hunter", 1000, "fr").short).toBe(true);
  });

  it("la file compte dans ce que l'armée mange", () => {
    for (const [hunter, sugar] of [
      [10, 50_000],
      [10, 0],
      [0, 0],
    ] as const) {
      const state: PlayerState = {
        ...player(4, sugar),
        troops: partyOf({ hunter }),
        training: { troop: "hunter", remaining: 400, nextAt: T0 + 1000 },
        trainingQueue: [{ troop: "hunter", count: 100, paid: player(4).resources }],
      };
      const born = { ...player(4), troops: partyOf({ hunter: hunter + 500 }) };
      const made = (crisisRate(state, productionRate(state, "sugar")) * 3_600_000) / MICRO;
      expect(hungerNow(state, "fr")?.text).toBe(hungerNow(born, "fr")?.text);
      expect(perHour(hungerNow(state, "fr")?.text)).toBeGreaterThan(made);
      expect(hungerNow(state, "fr")?.short).toBe(true);
    }
  });

  it("aucune cellule fille : rien en tout, puis ce que mangeront les premières", () => {
    const none = { ...player(4), troops: partyOf({}) };
    expect(hungerNow(none, "fr")).toBeNull();
    expect(perHour(hungerMore(none, "hunter", 5, "fr").text)).toBeGreaterThan(0);
  });

  it("très grande, elle s'abrège à l'écran et se dit en entier", () => {
    const vast = hungerNow({ ...player(4), troops: partyOf({ hunter: 90_000 }) }, "fr");
    expect(vast?.text).toMatch(/^−[\d,]+[kM]\u00A0\/\u00A0h$/);
    expect(vast?.said).toMatch(/^−\d+\s\d{3}(\s\d{3})?\u00A0\/\u00A0h$/u);
  });
});

describe("choisir une cellule fille, compté (C-17)", () => {
  const picking = (troop: TroopId) => {
    const shelf = memory();
    countGesturesOn(shelf);
    notePick(armyLines({ ...player(8), troopRank: 2 }), troop);
    return pendingGestures(shelf);
  };

  it("chaque choix, et à part une ancienne et une fermée", () => {
    expect(picking("toxic")).toEqual({ troopSheet: 1 });
    expect(picking("hunter")).toEqual({ troopSheet: 1, oldTroops: 1 });
    expect(picking("rotifer")).toEqual({ troopSheet: 1, lockedTroops: 1 });
  });
});

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("au palier des cellules filles : le cadenas de leurs niveaux, pas la défense", () => {
    const items = helpItems(player(4), NOTHING);
    expect(closedRanks(player(4)).length).toBeGreaterThan(0);
    expect(items).toEqual([
      "nursery",
      "head",
      "upkeep",
      "attack",
      "birth",
      "cost",
      "pick",
      "levels",
      "closed",
    ]);
  });

  it("les rivaux ouverts : la défense en plus ; tous les niveaux acquis : plus de cadenas", () => {
    const open = player(5);
    expect(closedRanks(open).length).toBeGreaterThan(0);
    expect(helpItems(open, NOTHING)).toEqual([
      "nursery",
      "head",
      "upkeep",

      "attack",
      "defense",
      "birth",
      "cost",
      "pick",
      "levels",
      "closed",
    ]);
    expect(helpItems({ ...open, troopRank: 5 }, NOTHING)).not.toContain("closed");
  });

  it("le rôle d'une cellule qui défend attend les rivaux", () => {
    const seen = (tier: number, picked: TroopId) =>
      helpItems({ ...player(tier), troopRank: 2 }, { ...NOTHING, picked }).includes("role");
    expect([seen(4, "guardian"), seen(5, "guardian")]).toEqual([false, true]);
    expect(seen(4, "carrier")).toBe(true);
  });
});

describe("l'aide suit ce que l'écran montre", () => {
  it("la cellule choisie dit son rôle, si elle en a un", () => {
    expect(helpItems(player(8), { ...NOTHING, picked: "hunter" })).not.toContain("role");
    const two = { ...player(8), troopRank: 2 };
    expect(helpItems(two, { ...NOTHING, picked: "carrier" })).toContain("role");
    expect(helpItems(two, { ...NOTHING, picked: "nautiloid" })).not.toContain("role");
  });

  it("la famine s'ajoute à l'entretien quand le panneau la montre", () => {
    expect(helpItems(player(8), NOTHING)).not.toContain("short");
    expect(helpItems(player(8), { ...NOTHING, short: true })).toEqual(
      expect.arrayContaining(["upkeep", "short"]),
    );
  });

  it("la file n'a pas de signe à elle : l'aide ne le nomme pas", () => {
    const births = (state: PlayerState, troop: "hunter" | "swift"): PlayerState => {
      const step = applyOrder(state, { type: "trainTroop", troop, count: 2 }, state.now);
      if (!step.ok) throw new Error(step.error);
      return step.state;
    };
    const two = births(births(player(8), "hunter"), "swift");
    expect(two.trainingQueue).toHaveLength(1);
    const ids = centrosomeSheetLegend(two, null, "fr").map(({ id }) => id);
    expect(ids).not.toContain("queue");
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("le Réticulum se nomme quand un niveau fermé est choisi, et seulement alors", () => {
    const state = { ...player(8), troopRank: 2 };
    const named = (picked: TroopId | null): boolean =>
      centrosomeSheetLegend(state, picked, "fr").some(({ id }) => id === "organelle-reticulum");
    expect(closedRanks(state).length).toBeGreaterThan(0);
    expect([named(null), named("toxic"), named("rotifer")]).toEqual([false, false, true]);
  });

  it("le prix de la cellule choisie est nommé, même quand le Noyau commande", () => {
    const at = (tier: number, nucleus: number, picked: TroopId) => {
      const base = player(tier);
      const organelles = { ...base.organelles, nursery: 9, nucleus };
      const state = { ...base, troopRank: 2, organelles };
      return {
        step: levelView(state, "nursery").step?.kind,
        ids: centrosomeSheetLegend(state, picked, "fr").map(({ id }) => id),
      };
    };
    const held = at(8, 9, "toxic");
    expect(held.step).toBe("nucleus");
    for (const id of ["bricks", "proteins", "levelUp"])
      expect(held.ids.filter((one) => one === id)).toEqual([id]);
    const free = at(4, 20, "hunter");
    expect(free.ids).toContain("levelUp");
    expect(free.ids).not.toContain("proteins");
    for (const { ids } of [held, free]) expect(new Set(ids).size).toBe(ids.length);
  });

  it("sans aucune cellule fille : rien sur un total qui n'est pas montré", () => {
    const none = { ...player(4), troops: partyOf({}) };
    expect(helpItems(none, NOTHING)).toEqual([
      "nursery",
      "upkeep",
      "attack",
      "birth",
      "cost",
      "pick",
      "levels",
      "closed",
    ]);
  });
});

describe("l'unique « ? » du Centrosome bâti nomme aussi sa partie organite (G-60)", () => {
  it("le niveau et le prix de montée ; ni l'ATP ni la durée, déjà nommés par l'armée", () => {
    const state = player(8);
    const ids = centrosomeSheetLegend(state, null, "fr").map((entry) => entry.id);
    expect(ids).toEqual(expect.arrayContaining(["level"]));
    expect(ids).not.toContain("sugar");
    expect(ids).not.toContain("time");
  });
});
