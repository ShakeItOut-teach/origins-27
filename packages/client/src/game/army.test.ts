import { MICRO, applyOrder, createPlayer, partyOf } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { armyView, growingOf, pickedTroop, ranksOf } from "./army";

const T0 = 1_800_000_000_000;

function player(troopRank: number, troops: Partial<Party> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = 100_000 * MICRO;
  return {
    ...base,
    tier: 9,
    troopRank,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
    troops: partyOf(troops),
  };
}

function birth(state: PlayerState, troop: TroopId): PlayerState {
  const step = applyOrder(state, { type: "trainTroop", troop, count: 2 }, state.now);
  if ("error" in step) throw new Error(step.error);
  return step.state;
}

describe("l'armée d'abord : ce que le Centrosome montre à l'ouverture", () => {
  it("les cellules filles qu'on a passent devant celles qu'on n'a pas, les plus puissantes en tête", () => {
    const view = armyView(player(1, { armored: 3, swift: 8 }), null);
    expect(view.front).toEqual(["armored", "swift", "hunter"]);
    expect(view.old).toEqual([]);
  });

  it("à puissance différente, la plus forte d'abord", () => {
    const view = armyView(player(2, { guardian: 5, toxic: 1, scout: 9 }), null);
    expect(view.front.slice(0, 3)).toEqual(["toxic", "scout", "guardian"]);
  });

  it("un niveau qu'on a dépassé se range avec les anciennes", () => {
    const view = armyView(player(2, { hunter: 300, toxic: 4 }), null);
    expect(view.front).toEqual(["toxic", "scout", "guardian", "carrier"]);
    expect(view.old).toEqual(["hunter", "armored", "swift"]);
    const more = armyView(player(3, { hunter: 5, scout: 2, rotifer: 1 }), null);
    expect(more.old.slice(0, 3)).toEqual(["scout", "hunter", "toxic"]);
  });

  it("un niveau tout juste ouvert ne cache pas l'armée qu'on a", () => {
    const view = armyView(player(2, { hunter: 300, armored: 20 }), null);
    expect(view.front.slice(0, 2)).toEqual(["hunter", "armored"]);
    expect(view.front.slice(2)).toEqual(["toxic", "scout", "guardian", "carrier"]);
    expect(view.old).toEqual(["swift"]);
  });

  it("la dernière qu'on a fait naître, et celles qui naissent, ne sont jamais des anciennes", () => {
    const state = player(3, { hunter: 40, toxic: 10, rotifer: 2 });
    expect(armyView(state, "toxic").front).toContain("toxic");
    expect(armyView(state, null).old).toContain("toxic");
    expect(armyView(birth(state, "swift"), null).front).toContain("swift");
  });

  it("sans aucune cellule fille : le dernier niveau ouvert, les autres parmi les anciennes", () => {
    expect(armyView(player(1), null)).toEqual({ front: ["hunter", "armored", "swift"], old: [] });
    const view = armyView(player(3), null);
    expect(ranksOf(view.front)).toEqual([3]);
    expect(ranksOf(view.old)).toEqual([1, 2]);
  });

  it("chaque cellule fille ouverte est d'un côté ou de l'autre, une seule fois", () => {
    const view = armyView(player(4, { hunter: 2, rotifer: 1 }), "scout");
    const all = [...view.front, ...view.old];
    expect(new Set(all).size).toBe(all.length);
    expect(ranksOf(all)).toEqual([1, 2, 3, 4]);
  });
});

describe("celles qui vont naître", () => {
  it("se comptent par cellule fille, le lot en cours et la file ensemble", () => {
    const state = birth(birth(birth(player(1), "hunter"), "swift"), "hunter");
    expect(growingOf(state)).toEqual(
      new Map([
        ["hunter", 4],
        ["swift", 2],
      ]),
    );
    expect(growingOf(player(1)).size).toBe(0);
  });
});

describe("la cellule fille choisie", () => {
  const view = { front: ["toxic", "hunter"], old: ["swift"] } as const;

  it("celle qu'on touche, puis la dernière qu'on a fait naître, puis la tête de l'armée", () => {
    expect(pickedTroop(view, "swift", "hunter")).toBe("swift");
    expect(pickedTroop(view, null, "hunter")).toBe("hunter");
    expect(pickedTroop(view, null, null)).toBe("toxic");
  });

  it("une cellule fille qui n'est pas ouverte ici est ignorée", () => {
    expect(pickedTroop(view, null, "nautiloid")).toBe("toxic");
    expect(pickedTroop({ front: [], old: [] }, null, "hunter")).toBeNull();
  });
});
