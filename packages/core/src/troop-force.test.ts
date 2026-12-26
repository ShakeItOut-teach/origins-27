// Ce que la tête du Centrosome montre de toutes les cellules filles (ADR 0131) : combien vivent,
// à la maison comme en sortie, et leur attaque et leur défense mises ensemble. Le moteur fait
// les sommes (règle F-01), l'écran ne fait que les écrire.
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  applyOrder,
  cellsMissing,
  createPlayer,
  groupLeft,
  partyDefense,
  partyOf,
  troopForce,
  troopsOwned,
} from "./index";
import type { PlayerState } from "./index";
import type { Escort, Hunt, Raid } from "./types";

const T0 = 1_800_000_000_000;

function home(): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...base, tier: 8, troops: partyOf({ hunter: 10, guardian: 2 }) };
}

const hunt: Hunt = {
  type: "hunt",
  prey: "h:1:1",
  kind: "soft",
  power: 1,
  proteins: 0,
  energy: 1,
  restMs: 0,
  party: partyOf({ hunter: 4 }),
  startedAt: T0,
  arrivesAt: T0 + 1,
  resolveAt: T0 + 2,
  returnsAt: T0 + 3,
  outcome: { won: true, struck: false, losses: partyOf({ hunter: 1 }) },
  cancelled: false,
};

const raid: Raid = {
  type: "raid",
  rival: "r:1",
  kind: "soft",
  power: 1,
  sugar: 0,
  bricks: 0,
  proteins: 0,
  energy: 1,
  restMs: 0,
  party: partyOf({ toxic: 3 }),
  startedAt: T0,
  arrivesAt: T0 + 1,
  resolveAt: T0 + 2,
  returnsAt: T0 + 3,
  outcome: null,
  cancelled: false,
};

const escort: Escort = {
  attack: "a1",
  slot: 9,
  party: partyOf({ armored: 5 }),
  startedAt: T0,
  arrivesAt: T0 + 1,
  returnsAt: null,
  losses: partyOf({ armored: 2 }),
  held: true,
};

const power = (id: "hunter" | "guardian" | "toxic" | "armored"): number => BALANCE.troops[id].power;

describe("les survivantes d'un groupe (groupLeft)", () => {
  it("ce qui est parti moins ce qui est tombé ; tout le groupe tant que rien n'est joué", () => {
    expect(groupLeft(hunt)).toEqual(partyOf({ hunter: 3 }));
    expect(groupLeft(raid)).toEqual(raid.party);
  });
});

describe("la force de toutes les cellules filles (troopForce, ADR 0131)", () => {
  it("à la maison : leur nombre, leur attaque et leur défense mises ensemble", () => {
    const force = troopForce(home());
    expect(force.count).toBe(12);
    expect(force.attack).toBe(10 * power("hunter") + 2 * power("guardian"));
    expect(force.defense).toBe(partyDefense(partyOf({ hunter: 10, guardian: 2 })));
  });

  it("en chasse, en attaque et en renfort, elles comptent ; les tombées au combat, non", () => {
    const state = { ...home(), sorties: [hunt, raid], escort };
    const force = troopForce(state);
    // 12 à la maison, 4 − 1 en chasse, 3 en attaque, 5 − 2 en renfort.
    expect(force.count).toBe(12 + 3 + 3 + 3);
    expect(force.attack).toBe(
      13 * power("hunter") + 2 * power("guardian") + 3 * power("toxic") + 3 * power("armored"),
    );
    expect(force.defense).toBe(
      partyDefense(partyOf({ hunter: 13, guardian: 2, toxic: 3, armored: 3 })),
    );
  });

  it("celles qui vont naître ne comptent pas encore", () => {
    const rich = {
      ...home(),
      organelles: { ...home().organelles, nursery: 3 },
      resources: { sugar: 10_000 * MICRO, bricks: 10_000 * MICRO, proteins: 10_000 * MICRO },
    };
    const first = applyOrder(rich, { type: "trainTroop", troop: "hunter", count: 6 }, rich.now);
    if (!first.ok) throw new Error(first.error);
    const second = applyOrder(
      first.state,
      { type: "trainTroop", troop: "swift", count: 2 },
      rich.now,
    );
    if (!second.ok) throw new Error(second.error);
    expect(troopForce(second.state).count).toBe(12);
    // `troopsOwned` les compte, elle : c'est toute la différence.
    expect(troopsOwned(second.state)).toBe(12 + 6 + 2);
  });

  it("sans cellule fille : rien, et aucune force", () => {
    const empty = { ...home(), troops: partyOf() };
    expect(troopForce(empty)).toEqual({ count: 0, attack: 0, defense: 0 });
  });
});

describe("ce qui retient des cellules demandées", () => {
  const price = { sugar: 1, bricks: 1, proteins: 1 };
  const held = (home: number, locked: number, away: number): PlayerState => {
    const lot = { troop: "hunter", into: "toxic", count: locked, remaining: locked } as const;
    return {
      ...createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 }),
      troops: partyOf({ hunter: home }),
      splicing: locked === 0 ? null : { nextAt: T0 + 9, lots: [{ ...lot, at: T0, price }] },
      sorties: away === 0 ? [] : [{ ...hunt, party: partyOf({ hunter: away }), outcome: null }],
    };
  };

  it.each([
    ["rien ne manque", held(100, 50, 50), 100, "none"],
    ["il en faut plus qu'il n'en vit", held(10, 40, 40), 100, "none"],
    ["celles en route suffisent", held(0, 0, 100), 100, "away"],
    ["les enfermées seules suffisent", held(0, 100, 0), 100, "locked"],
    ["il faut les deux", held(0, 50, 50), 100, "both"],
    ["l'une ou l'autre suffit", held(0, 100, 100), 100, "away"],
  ])("%s", (_, state, hunter, said) => {
    expect(cellsMissing(state, partyOf({ hunter }))).toBe(said);
  });

  it("une troupe attend une transformation, l'autre un retour : les deux", () => {
    const state = held(0, 50, 0);
    const out = { ...hunt, party: partyOf({ swift: 5 }), outcome: null };
    const asked = partyOf({ hunter: 50, swift: 5 });
    expect(cellsMissing({ ...state, sorties: [out] }, asked)).toBe("both");
  });
});
