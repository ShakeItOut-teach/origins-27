import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema, ORGANELLE_IDS } from ".";
import type { OrganelleId } from ".";

const ROTATION = BALANCE.nucleusRotation;

/** La ligne du rang r du Noyau, telle que le moteur la lit : la table, puis le cycle. */
function row(rank: number): readonly OrganelleId[] {
  const index = rank - 2;
  return index < ROTATION.ranks.length
    ? (ROTATION.ranks[index] ?? [])
    : (ROTATION.cycle[(index - ROTATION.ranks.length) % ROTATION.cycle.length] ?? []);
}

describe("la rotation des prérequis du Noyau (lot 3, ADR 0104)", () => {
  it("une ligne par rang de 2 à 13, puis deux lignes qui tournent : A aux rangs pairs, B aux impairs", () => {
    expect(ROTATION.ranks).toHaveLength(12);
    expect(ROTATION.cycle).toHaveLength(2);
    expect(row(14)).toEqual(row(16));
    expect(row(20)).toEqual(row(14));
    expect(row(15)).toEqual(row(19));
    expect(row(14)).toContain("symbiosome");
    expect(row(15)).toContain("junctions");
  });

  it("3 à 5 organites aux rangs 2 à 8, 5 à 7 dès le rang 9 ; l'ensemble change à chaque rang", () => {
    for (let rank = 2; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      const count = row(rank).length;
      if (rank <= 8) expect(count).toBeGreaterThanOrEqual(3);
      if (rank <= 8) expect(count).toBeLessThanOrEqual(5);
      else expect([5, 6, 7]).toContain(count);
      if (rank > 2) expect(row(rank)).not.toEqual(row(rank - 1));
    }
  });

  it("les rangs 2 à 6 ne demandent que les quatre organites du tout début", () => {
    const start = new Set<OrganelleId>(["mitochondrion", "vacuole", "cilia", "ribosome"]);
    for (let rank = 2; rank <= 6; rank++) {
      for (const id of row(rank)) expect(start.has(id), `${id} au rang ${String(rank)}`).toBe(true);
    }
  });

  it("aucun organite oublié, jamais le Noyau ; aucun absent deux rangs de suite dès le rang 10", () => {
    const asked = new Set<OrganelleId>();
    for (let rank = 2; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      for (const id of row(rank)) asked.add(id);
    }
    expect([...asked].sort()).toEqual(ORGANELLE_IDS.filter((id) => id !== "nucleus").sort());
    for (const id of ORGANELLE_IDS.filter((one) => one !== "nucleus")) {
      for (let rank = 10; rank <= BALANCE.higherRanks.maxLevel; rank++) {
        const seen = row(rank).includes(id) || row(rank - 1).includes(id);
        const before = Array.from({ length: rank - 2 }, (_, at) => row(at + 2)).some((line) =>
          line.includes(id),
        );
        if (before)
          expect(seen, `${id} aux rangs ${String(rank - 1)} et ${String(rank)}`).toBe(true);
      }
    }
  });

  it("le schéma refuse le Noyau dans une ligne, un organite demandé deux fois, une ligne vide", () => {
    const parse = (ranks: unknown) =>
      BalanceSchema.safeParse({ ...BALANCE, nucleusRotation: { ...ROTATION, ranks } }).success;
    expect(parse(ROTATION.ranks)).toBe(true);
    expect(parse([["nucleus", "vacuole"]])).toBe(false);
    expect(parse([["vacuole", "vacuole"]])).toBe(false);
    expect(parse([[]])).toBe(false);
  });
});
