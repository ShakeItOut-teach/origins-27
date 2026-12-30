import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema, ORGANELLE_IDS, RESOURCE_IDS, RETIRED_ORGANELLES } from ".";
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
    expect(row(15)).toEqual([
      "vacuole",
      "ribosome",
      "nursery",
      "receptor",
      "plasmid",
      "reticulum",
      "spliceosome",
    ]);
    expect(row(14)).toContain("symbiosome");
    expect(row(15)).toEqual([
      "vacuole",
      "ribosome",
      "nursery",
      "receptor",
      "plasmid",
      "reticulum",
      "spliceosome",
    ]);
  });

  it("3 à 5 organites aux rangs 2 à 8, 4 à 7 dès le rang 9 ; l'ensemble change à chaque rang", () => {
    for (let rank = 2; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      const count = row(rank).length;
      if (rank <= 8) expect(count).toBeGreaterThanOrEqual(3);
      if (rank <= 8) expect(count).toBeLessThanOrEqual(5);
      else expect([4, 5, 6, 7]).toContain(count);
      if (rank > 2) expect(row(rank)).not.toEqual(row(rank - 1));
    }
  });

  it("les rangs 2 à 6 ne demandent que les quatre organites du tout début", () => {
    const start = new Set<OrganelleId>(["mitochondrion", "vacuole", "cilia", "ribosome"]);
    for (let rank = 2; rank <= 6; rank++) {
      for (const id of row(rank)) expect(start.has(id), `${id} au rang ${String(rank)}`).toBe(true);
    }
  });

  it("aucun organite oublié, jamais le Noyau ni un retiré ; aucun absent deux rangs de suite dès le rang 10", () => {
    const demanded = ORGANELLE_IDS.filter(
      (id) => id !== "nucleus" && !RETIRED_ORGANELLES.includes(id),
    );
    const asked = new Set<OrganelleId>();
    for (let rank = 2; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      for (const id of row(rank)) asked.add(id);
    }
    expect([...asked].sort()).toEqual([...demanded].sort());
    for (const id of demanded) {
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

describe("les rangs des cellules filles (lot 3, ADR 0104, décision 6B)", () => {
  const RANKS = BALANCE.troopRanks;
  const parses = (troopRanks: unknown, troops: unknown = BALANCE.troops): boolean =>
    BalanceSchema.safeParse({ ...BALANCE, troopRanks, troops }).success;

  it("les rangs 2 à 5, niveaux 4, 8, 12, 16 ; chaque cellule fille a son rang", () => {
    expect(RANKS.map((entry) => entry.rank)).toEqual([2, 3, 4, 5]);
    expect(RANKS.map((entry) => entry.level)).toEqual([4, 8, 12, 16]);
    expect(RANKS.map((entry) => entry.formerTier)).toEqual([8, 10, 11, 12]);
    expect(BALANCE.troops.hunter.rank).toBe(1);
    expect(BALANCE.troops.toxic.rank).toBe(2);
    expect(BALANCE.troops.rotifer.rank).toBe(3);
    expect(BALANCE.troops.chaetognath.rank).toBe(4);
    expect(BALANCE.troops.eurypterid.rank).toBe(5);
    // Les troupes des 27 chemins viennent avec leur branche, sans recherche.
    expect(BALANCE.troops.diatom.rank).toBe(1);
  });

  it("la recherche du rang 5 coûte 10 000 protéines, cinq fois celle du rang 4, comme l'ATP et les lipides (ADR 0274)", () => {
    const [rank4, rank5] = RANKS.slice(-2).map(({ cost }) => cost);
    expect(rank5).toEqual({ sugar: 100_000, bricks: 100_000, proteins: 10_000 });
    for (const resource of RESOURCE_IDS) {
      expect(rank5?.[resource], resource).toBe((rank4?.[resource] ?? 0) * 5);
    }
  });

  it("le schéma refuse des rangs qui ne se suivent pas, et une cellule d'un rang que rien n'ouvre", () => {
    expect(parses(RANKS)).toBe(true);
    expect(parses(RANKS.slice(1))).toBe(false);
    expect(parses([RANKS[1], RANKS[0], RANKS[2], RANKS[3]])).toBe(false);
    expect(parses(RANKS.slice(0, 3))).toBe(false);
    const lower = RANKS.map((entry) => (entry.rank === 3 ? { ...entry, level: 4 } : entry));
    expect(parses(lower)).toBe(false);
    expect(parses(RANKS.map((entry) => ({ ...entry, hours: 0 })))).toBe(false);
    expect(parses(RANKS.map((entry) => ({ ...entry, organelles: ["nucleus"] })))).toBe(false);
    const troops = { ...BALANCE.troops, toxic: { ...BALANCE.troops.toxic, rank: 0 } };
    expect(parses(RANKS, troops)).toBe(false);
  });
});
