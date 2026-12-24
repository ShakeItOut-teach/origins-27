import { partyOf } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { FAR_MAX, formation, shownCount, SQUAD_MAX, squadOf, survivors } from "./tripCrew";
import { army } from "./tripSwim.fixture";

const crewOf = (total: number): readonly string[] => squadOf(army(total) ?? partyOf());

describe("le nombre de cellules dessinées", () => {
  it("3, 5 et 12 pour 3, 45 et 2 400, comme dans le film choisi", () => {
    expect([3, 45, 2400].map((total) => crewOf(total).length)).toEqual([3, 5, 12]);
  });

  it("jamais plus que le vrai nombre, jamais plus de douze, et jamais moins pour plus de monde", () => {
    let before = 0;
    for (let total = 1; total <= 3000; total += 1) {
      const shown = shownCount(total);
      expect(shown).toBeGreaterThanOrEqual(Math.max(1, before));
      expect(shown).toBeLessThanOrEqual(Math.min(total, SQUAD_MAX));
      before = shown;
    }
    expect(shownCount(0)).toBe(0);
    expect(shownCount(2400, FAR_MAX)).toBe(FAR_MAX);
  });

  it("chaque sorte a sa part, et se montre au moins une fois si la place le permet", () => {
    const squad = squadOf(partyOf({ hunter: 2000, armored: 390, swift: 10 }));
    expect(new Set(squad)).toEqual(new Set(["hunter", "armored", "swift"]));
    expect(squad.filter((id) => id === "hunter").length).toBeGreaterThan(6);
    const every = squadOf(partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 1]))));
    expect(new Set(every).size).toBe(every.length);
  });

  it("jamais plus d'une sorte que la sortie n'en compte", () => {
    const squad = squadOf(partyOf({ hunter: 4, swift: 1 }));
    expect(squad.filter((id) => id === "swift")).toHaveLength(1);
    expect(squadOf(partyOf())).toEqual([]);
  });

  it("les rapides ouvrent la marche, les cuirassées la ferment", () => {
    const squad = crewOf(2400);
    expect(squad[0]).toBe("swift");
    expect(squad.at(-1)).toBe("armored");
  });
});

describe("celles qui rentrent", () => {
  it("sont prises dans le groupe parti, sorte par sorte", () => {
    const party = partyOf({ hunter: 15, armored: 15, swift: 15 });
    const squad = squadOf(party);
    const left = survivors(squad, party, partyOf({ hunter: 15, armored: 0, swift: 2 }));
    expect(new Set(left.map((rank) => squad[rank]))).toEqual(new Set(["hunter", "swift"]));
    expect(new Set(left).size).toBe(left.length);
    expect(survivors(squad, party, partyOf())).toEqual([]);
    expect(survivors(squad, party, party)).toEqual([...squad.keys()]);
  });

  it("rentrent à proportion des vraies pertes, et jamais aucune tant qu'il reste une survivante", () => {
    type Troops = Parameters<typeof partyOf>[0];
    const back = (sent: Troops, left: Troops, most = SQUAD_MAX): number => {
      const party = partyOf(sent);
      return survivors(squadOf(party, most), party, partyOf(left)).length;
    };
    const half = back({ hunter: 2400 }, { hunter: 1080 });
    expect(half).toBeGreaterThanOrEqual(5);
    expect(half).toBeLessThanOrEqual(6);
    expect(back({ hunter: 1000 }, { hunter: 999 })).toBeGreaterThanOrEqual(11);
    const [all, some] = [800, 336].map((n) => ({ hunter: n, armored: n, swift: n }));
    expect(back(all, some, FAR_MAX)).toBeLessThan(3);
    expect(back({ hunter: 2, armored: 1, swift: 1, toxic: 1 }, { toxic: 1 })).toBe(1);
    expect(back({ hunter: 2, armored: 1 }, {})).toBe(0);
  });
});

describe("la formation", () => {
  it("la tête devant, le groupe centré, personne sur la place d'une autre", () => {
    for (const count of [1, 3, 5, 12]) {
      const slots = formation(count);
      expect(slots).toHaveLength(count);
      expect(slots.reduce((sum, { x }) => sum + x, 0)).toBeCloseTo(0);
      expect(Math.max(...slots.map(({ x }) => x))).toBe(slots[0]?.x);
      for (const [index, one] of slots.entries()) {
        for (const other of slots.slice(index + 1)) {
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThanOrEqual(20);
        }
      }
    }
  });
});
