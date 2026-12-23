import { MICRO, applyOrder, createPlayer, partyOf, trainingRefusal } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { armyView, growingOf, keptArmy, openingPick, pickedTroop, ranksOf } from "./army";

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
  it("celles qu'on a devant celles qu'on n'a pas ; du plus haut niveau au plus bas, puis la plus forte", () => {
    const view = armyView(player(1, { armored: 3, swift: 8 }), null);
    expect(view.front).toEqual(["armored", "swift", "hunter"]);
    expect(view.old).toEqual([]);
  });

  it("à puissance différente, la plus forte d'abord", () => {
    const view = armyView(player(2, { guardian: 5, toxic: 1, scout: 9 }), null);
    expect(view.front.slice(0, 3)).toEqual(["toxic", "scout", "guardian"]);
  });

  it("le niveau passe avant la puissance", () => {
    const view = armyView(player(3, { salp: 1, toxic: 1 }), "toxic");
    expect(view.front.slice(0, 2)).toEqual(["salp", "toxic"]);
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

describe("écran ouvert, le rangement ne bouge plus", () => {
  it("écran ouvert, ni une naissance ni une mort ne déplacent une case ; un niveau qui s'ouvre s'ajoute à la fin", () => {
    const opened = armyView(player(2, { hunter: 300, armored: 20 }), null);
    expect(keptArmy(opened, player(2, { hunter: 300, armored: 20, toxic: 1 }))).toEqual(opened);
    expect(keptArmy(opened, player(2, { armored: 20 }))).toEqual(opened);
    const more = keptArmy(opened, player(3, { hunter: 300, armored: 20 }));
    expect(more.old).toEqual(opened.old);
    expect(more.front.slice(0, opened.front.length)).toEqual(opened.front);
    expect(ranksOf(more.front.slice(opened.front.length))).toEqual([3]);
  });

  it("la cellule choisie à l'ouverture ne change pas quand une plus forte naît", () => {
    const before = player(2, { scout: 9 });
    const after = player(2, { scout: 9, toxic: 1 });
    expect(pickedTroop(armyView(after, null), openingPick(before, null), null)).toBe("scout");
    expect(openingPick(before, "guardian")).toBe("guardian");
    expect(openingPick({ ...before, tier: 1 }, null)).toBeNull();
  });
});

describe("la première visite", () => {
  it("rien de retenu : la première qu'on peut faire naître tout de suite", () => {
    const poor = {
      ...player(2),
      resources: { sugar: 75 * MICRO, bricks: 100 * MICRO, proteins: 100 * MICRO },
    };
    const payable = armyView(poor, null).front.filter(
      (id) => trainingRefusal(poor, id, 1) === null,
    );
    expect(payable.length).toBeGreaterThan(0);
    expect(payable).not.toContain(armyView(poor, null).front[0]);
    expect(openingPick(poor, null)).toBe(payable[0]);
  });

  it("aucune n'est payable : la première de la liste, pour qu'on voie ce qui manque", () => {
    const broke = { ...player(1), resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(openingPick(broke, null)).toBe(armyView(broke, null).front[0]);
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
