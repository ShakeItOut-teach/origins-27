import { createPlayer, forkBranches } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, OrderSchema } from "@o27/data";
import type { PathId } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { pathOrder, robotPath, withPathTroop } from "./paths";
import { HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON = 1_800_000_000_000;

function player(
  tier: number,
  path: PathId | null = null,
  sense: PathId | null = null,
): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 9 * 86_400_000, { worldSeed: 27, slot: 4 });
  const choice = (chosen: PathId | null) =>
    chosen === null ? null : { path: chosen, at: base.now };
  return { ...base, tier, paths: { breath: choice(path), sense: choice(sense) } };
}

describe("les robots et les 27 chemins (RJ-04, RJ-07)", () => {
  it("des graines qui se suivent prennent les trois branches à tour de rôle", () => {
    const taken = [0, 1, 2].map((seed) => robotPath(seed, "breath"));
    expect([...taken].sort()).toEqual([...forkBranches("breath")].sort());
    expect(robotPath(3, "breath")).toBe(taken[0]);
  });

  it("les graines 0 à 8 jouent les neuf paires du souffle et de la perception", () => {
    const pairs = new Set(
      Array.from(
        { length: 9 },
        (_, seed) => `${robotPath(seed, "breath")}+${robotPath(seed, "sense")}`,
      ),
    );
    expect(pairs.size).toBe(9);
    for (let seed = 0; seed < 9; seed += 1) {
      expect(forkBranches("sense")).toContain(robotPath(seed, "sense"));
    }
  });

  it("avec l'aperçu, la perception vient après le souffle, à son palier, une seule fois", () => {
    const tier = BALANCE.paths.forks.sense.tier;
    // Le souffle d'abord.
    expect(pathOrder(player(tier), 4, true)).toEqual({
      type: "choosePath",
      path: robotPath(4, "breath"),
    });
    expect(pathOrder(player(tier - 1, "fermentation"), 4, true)).toBeNull();
    const order = pathOrder(player(tier, "fermentation"), 4, true);
    expect(order).toEqual({ type: "choosePath", path: robotPath(4, "sense") });
    expect(OrderSchema.safeParse(order).success).toBe(true);
    expect(pathOrder(player(tier, "fermentation", "ocellus"), 4, true)).toBeNull();
    // Pour mesurer le souffle seul, la perception reste ouverte.
    expect(pathOrder(player(tier, "fermentation"), 4, ["breath"])).toBeNull();
  });

  it("sa cellule de la perception remplace une naissance sur deux, de son rang ou du rang 2", () => {
    const chosen = player(9, "fermentation", "ocellus");
    const some = {
      ...chosen,
      troops: { ...chosen.troops, toxic: 6, hunter: 9, metopus: 6, erythropsidinium: 2 },
    };
    expect(withPathTroop(some, "toxic")).toBe("erythropsidinium");
    // Jamais à la place d'une naissance de rang 1 (spécification, partie 9).
    expect(BALANCE.troops.hunter.upkeep).toBe(1);
    expect(withPathTroop(some, "hunter")).toBe("hunter");
    const even = { ...some, troops: { ...some.troops, erythropsidinium: 6 } };
    expect(withPathTroop(even, "toxic")).toBe("toxic");
    // Avec moins de cellules du souffle, celle du souffle revient à son tour.
    expect(withPathTroop({ ...even, troops: { ...even.troops, metopus: 2 } }, "toxic")).toBe(
      "metopus",
    );
  });

  it("sans l'aperçu, un robot ne choisit rien : il joue le jeu en ligne", () => {
    expect(pathOrder(player(9), 1, false)).toBeNull();
  });

  it("avec l'aperçu, il choisit au palier de la fourche, une seule fois", () => {
    const tier = BALANCE.paths.forks.breath.tier;
    expect(pathOrder(player(tier - 1), 1, true)).toBeNull();
    const order = pathOrder(player(tier), 1, true);
    expect(order).toEqual({ type: "choosePath", path: robotPath(1, "breath") });
    expect(OrderSchema.safeParse(order).success).toBe(true);
    expect(pathOrder(player(tier, "fermentation"), 1, true)).toBeNull();
  });

  it("au rang de la fourche, une naissance sur deux va à la cellule de sa branche", () => {
    expect(withPathTroop(player(9), "toxic")).toBe("toxic");
    const chosen = player(9, "fermentation");
    expect(withPathTroop(chosen, "toxic")).toBe("toxic");
    const some = { ...chosen, troops: { ...chosen.troops, toxic: 4, hunter: 9, metopus: 3 } };
    expect(withPathTroop(some, "toxic")).toBe("metopus");
    expect(withPathTroop({ ...some, troops: { ...some.troops, metopus: 4 } }, "toxic")).toBe(
      "toxic",
    );
    // Un autre rang (un autre entretien) n'est pas remplacé.
    expect(withPathTroop(some, "hunter")).toBe("hunter");
    expect(withPathTroop(some, "rotifer")).toBe("rotifer");
  });

  it("au rythme humain, les robots choisissent leur branche et en font naître les cellules", () => {
    for (const seed of [6, 7, 8]) {
      let last: PlayerState | null = null;
      simulateHuman({
        ...HUMAN_TEN_A_DAY,
        days: 8,
        seed,
        worldSeed: 27,
        slot: 4,
        paths: true,
        observe: {
          dayEnd(state) {
            last = state;
          },
        },
      });
      const state = last as PlayerState | null;
      if (state === null) throw new Error("une fin de journée attendue");
      const chosen = state.paths.breath;
      expect(chosen?.path).toBe(robotPath(seed, "breath"));
      // Le choix tombe le jour de la fourche (jour 4), pas avant.
      expect(chosen?.at).toBeGreaterThanOrEqual(SEASON + 3 * 86_400_000);
      const troop = BALANCE.paths.branches[robotPath(seed, "breath")].troop;
      expect(state.troops[troop]).toBeGreaterThan(0);
    }
  });

  it("sans l'aperçu, la même saison ne prend aucune branche", () => {
    let last: PlayerState | null = null;
    simulateHuman({
      ...HUMAN_TEN_A_DAY,
      days: 6,
      seed: 7,
      worldSeed: 27,
      slot: 4,
      observe: {
        dayEnd(state) {
          last = state;
        },
      },
    });
    expect((last as PlayerState | null)?.paths).toEqual({ breath: null, sense: null });
  });

  it("au rythme humain, ils prennent aussi la perception au jour 9 et en font naître les cellules", () => {
    for (const seed of [12, 13, 16]) {
      let last: PlayerState | null = null;
      simulateHuman({
        ...HUMAN_TEN_A_DAY,
        days: 11,
        seed,
        worldSeed: 27,
        slot: 4,
        paths: true,
        observe: {
          dayEnd(state) {
            last = state;
          },
        },
      });
      const state = last as PlayerState | null;
      if (state === null) throw new Error("une fin de journée attendue");
      const chosen = state.paths.sense;
      expect(chosen?.path).toBe(robotPath(seed, "sense"));
      expect(chosen?.at).toBeGreaterThanOrEqual(SEASON + 8 * 86_400_000);
      const troop = BALANCE.paths.branches[robotPath(seed, "sense")].troop;
      expect(state.troops[troop]).toBeGreaterThan(0);
    }
  });
});
