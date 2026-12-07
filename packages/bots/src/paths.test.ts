import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, OrderSchema, PATH_IDS } from "@o27/data";
import type { PathId } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { pathOrder, robotPath, withPathTroop } from "./paths";
import { HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON = 1_800_000_000_000;

function player(tier: number, path: PathId | null = null): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 5 * 86_400_000, { worldSeed: 27, slot: 4 });
  return { ...base, tier, paths: { breath: path === null ? null : { path, at: base.now } } };
}

describe("les robots et les 27 chemins (RJ-04)", () => {
  it("des graines qui se suivent prennent les trois branches à tour de rôle", () => {
    const taken = [0, 1, 2].map((seed) => robotPath(seed, "breath"));
    expect([...taken].sort()).toEqual([...PATH_IDS].sort());
    expect(robotPath(3, "breath")).toBe(taken[0]);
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
    expect((last as PlayerState | null)?.paths).toEqual({ breath: null });
  });
});
