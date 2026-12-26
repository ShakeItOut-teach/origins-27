import {
  MICRO,
  applyOrder,
  closedRanks,
  createPlayer,
  partyOf,
  trainingRefusal,
  troopShown,
} from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { armyLines, growingOf, openTroopLike, openingPick, pickedTroop, ranksOf } from "./army";
import type { ArmyRole } from "./army";
import { ordered, splicer, transform } from "./splice.fixture";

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

const lineOf = (state: PlayerState, role: ArmyRole) => {
  const line = armyLines(state).find((one) => one.role === role);
  if (line === undefined) throw new Error(`aucune ligne ${role}`);
  return line;
};

describe("l'armée par rôle, puis par niveau (ADR 0196)", () => {
  it("un rôle à la fois, toujours dans le même ordre, dès le palier des cellules filles", () => {
    const roles = (state: PlayerState) => armyLines(state).map(({ role }) => role);
    expect(roles({ ...player(1), tier: 4 })).toEqual(["frappe", "defend", "file", "porte"]);
    for (const rank of [1, 2])
      expect(roles(player(rank))).toEqual(["frappe", "defend", "file", "porte"]);
  });

  it("un rôle encore fermé se montre par sa plus basse troupe, fermée, et ne s'ouvre jamais seul", () => {
    const line = lineOf(player(1), "porte");
    expect([line.open, line.owned]).toEqual([false, 0]);
    expect(line.lead).toBe(line.levels[0]?.troop);
    expect(line.levels.some(({ open }) => open)).toBe(false);
    expect(lineOf(player(2), "porte").open).toBe(true);
    const broke = { ...player(1), resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(openingPick(broke, null)).toBe("hunter");
  });

  it.each([1, 2, 3])(
    "chaque cellule fille ouverte ou fermée est là une seule fois, du plus bas niveau au plus haut (rang %i)",
    (rank) => {
      const state = player(rank);
      const all = armyLines(state).flatMap(({ levels }) => levels.map(({ troop }) => troop));
      const known = TROOP_IDS.filter((id) => troopShown(state, id));
      const closed = closedRanks(state).flatMap(({ troops }) => troops);
      expect(new Set(all)).toEqual(new Set([...known, ...closed]));
      expect(all).toHaveLength(known.length + closed.length);
      for (const { levels } of armyLines(state)) {
        const ranks = levels.map((level) => level.rank);
        expect(ranks).toEqual([...ranks].sort((one, other) => one - other));
      }
    },
  );

  it("la troupe d'une branche a sa case à part : jamais deux troupes au même niveau d'un rôle", () => {
    const paths = {
      breath: { path: "chemosynthesis", at: T0 },
      sense: { path: "pseudopods", at: T0 },
      body: { path: "colony", at: T0 },
    } as const;
    const lines = armyLines({ ...player(5), tier: 13, paths });
    expect(lines.map(({ role }) => role)).toEqual([
      ...["frappe", "defend", "file", "porte", "branche"],
    ]);
    expect(lines.at(-1)?.levels.map(({ troop, rank }) => [troop, rank])).toEqual([
      ["beggiatoa", 2],
      ["foraminifer", 3],
      ["volvox", 4],
    ]);
    for (const { role, levels } of lines)
      expect(new Set(levels.map(({ rank }) => rank)).size, role).toBe(levels.length);
  });

  it("les anciennes gardent leur nombre ; un niveau fermé se dit fermé, sans nombre", () => {
    const { levels } = lineOf(player(2, { hunter: 300, toxic: 4 }), "frappe");
    expect(levels.map(({ rank, owned, open }) => [rank, owned, open])).toEqual([
      [1, 300, true],
      [2, 4, true],
      [3, 0, false],
      [4, 0, false],
      [5, 0, false],
    ]);
  });

  it("les enfermées ne sont pas comptées deux fois au Centrosome", () => {
    const line = lineOf(
      ordered(splicer({ hunter: 67 }), [transform("hunter", "toxic", 25)]),
      "frappe",
    );
    expect(line.levels[0]).toMatchObject({ troop: "hunter", owned: 42, locked: 25 });
    expect(line.owned).toBe(42);
  });

  it("le rôle compte tous ses niveaux ensemble, et mène à la plus forte qu'on peut faire", () => {
    const state = birth(birth(player(3, { hunter: 300, toxic: 4 }), "hunter"), "toxic");
    const line = lineOf(state, "frappe");
    expect(line.owned).toBe(304);
    expect(line.lead).toBe(line.levels.filter(({ open }) => open).at(-1)?.troop);
  });

  it("les niveaux fermés se montrent dès le palier des cellules filles (ADR 0200)", () => {
    const early = { ...player(1), tier: 4 };
    const open = armyLines(early).flatMap(({ levels }) => levels.filter((level) => level.open));
    expect(open.map(({ troop }) => troop)).toEqual(["hunter", "armored", "swift"]);
    expect(ranksOf(armyLines(early))).toEqual([1, 2, 3, 4, 5]);
    expect(ranksOf(armyLines(player(1)))).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("la cellule fille montrée à l'ouverture", () => {
  it("la dernière qu'on a fait naître", () => {
    expect(openingPick(player(2, { scout: 9 }), "guardian")).toBe("guardian");
  });

  it("jamais une cellule fille fermée, ni rien avant les cellules filles", () => {
    expect(openingPick(player(2), "nautiloid")).toBe(lineOf(player(2), "frappe").lead);
    expect(openingPick({ ...player(2), tier: 1 }, null)).toBeNull();
  });

  it("rien de retenu : la première qu'on peut faire naître tout de suite", () => {
    const poor = {
      ...player(2),
      resources: { sugar: 75 * MICRO, bricks: 100 * MICRO, proteins: 100 * MICRO },
    };
    const leads = armyLines(poor).map(({ lead }) => lead);
    const payable = leads.filter((id) => trainingRefusal(poor, id, 1) === null);
    expect(payable.length).toBeGreaterThan(0);
    expect(payable).not.toContain(leads[0]);
    expect(openingPick(poor, null)).toBe(payable[0]);
  });

  it("aucune n'est payable : la première, pour qu'on voie ce qui manque", () => {
    const broke = { ...player(1), resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(openingPick(broke, null)).toBe("hunter");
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
  const lines = armyLines(player(2));

  it("celle qu'on touche, ouverte ou fermée ; sinon la tête du premier rôle", () => {
    expect(pickedTroop(lines, "swift")).toBe("swift");
    expect(pickedTroop(lines, "rotifer")).toBe("rotifer");
    expect(pickedTroop(lines, null)).toBe(lines[0]?.lead);
    expect(pickedTroop([], "hunter")).toBeNull();
  });
});

describe("la troupe qui illustre l'aide", () => {
  it("celle qu'on a choisie ; fermée, la plus forte ouverte de son rôle, sinon une autre ouverte", () => {
    const lines = armyLines(player(2));
    expect(openTroopLike(lines, "hunter")).toBe("hunter");
    expect(openTroopLike(lines, "rotifer")).toBe(lineOf(player(2), "frappe").lead);
    expect(openTroopLike(armyLines(player(1)), "nautiloid")).toBe("hunter");
  });
});
