import { createPlayer, forkBranches } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, OrderSchema, PATH_FORKS } from "@o27/data";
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
  body: PathId | null = null,
): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 17 * 86_400_000, { worldSeed: 27, slot: 4 });
  const choice = (chosen: PathId | null) =>
    chosen === null ? null : { path: chosen, at: base.now };
  return {
    ...base,
    tier,
    paths: { breath: choice(path), sense: choice(sense), body: choice(body) },
  };
}

describe("les robots et les 27 chemins (RJ-04, RJ-07, RJ-08)", () => {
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

  it("les graines 0 à 26 jouent les 27 espèces, une chacune", () => {
    const species = new Set(
      Array.from({ length: 27 }, (_, seed) =>
        PATH_FORKS.map((fork) => robotPath(seed, fork)).join("+"),
      ),
    );
    expect(species.size).toBe(27);
    // Les graines 0, 9 et 18 prennent chacune un corps différent.
    expect(new Set([0, 9, 18].map((seed) => robotPath(seed, "body"))).size).toBe(3);
  });

  it("avec l'aperçu, le corps vient après la perception, à son palier, une seule fois", () => {
    const tier = BALANCE.paths.forks.body.tier;
    expect(pathOrder(player(tier - 1, "fermentation", "ocellus"), 4, true)).toBeNull();
    const order = pathOrder(player(tier, "fermentation", "ocellus"), 4, true);
    expect(order).toEqual({ type: "choosePath", path: robotPath(4, "body") });
    expect(OrderSchema.safeParse(order).success).toBe(true);
    // La perception d'abord, même au palier du corps.
    expect(pathOrder(player(tier, "fermentation"), 4, true)).toEqual({
      type: "choosePath",
      path: robotPath(4, "sense"),
    });
    expect(pathOrder(player(tier, "fermentation", "ocellus", "shell"), 4, true)).toBeNull();
    // Pour mesurer le souffle et la perception seuls, le corps reste ouvert.
    expect(pathOrder(player(tier, "fermentation", "ocellus"), 4, ["breath", "sense"])).toBeNull();
  });

  it("sa cellule du corps remplace une naissance sur deux, de son rang ou du rang 3", () => {
    const chosen = player(11, "fermentation", "ocellus", "colony");
    const some = {
      ...chosen,
      troops: { ...chosen.troops, chaetognath: 6, rotifer: 6, toxic: 6, volvox: 2 },
    };
    expect(withPathTroop(some, "chaetognath")).toBe("volvox");
    expect(withPathTroop(some, "rotifer")).toBe("volvox");
    // Jamais à la place d'une naissance de rang 2 ou 1.
    expect(withPathTroop(some, "toxic")).not.toBe("volvox");
    expect(withPathTroop(some, "hunter")).toBe("hunter");
    const even = { ...some, troops: { ...some.troops, volvox: 6 } };
    expect(withPathTroop(even, "chaetognath")).toBe("chaetognath");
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
    expect((last as PlayerState | null)?.paths).toEqual({ breath: null, sense: null, body: null });
  });

  // Une saison par graine (12, 13 et 16), chacune dans son propre test, comme pour le corps : trois
  // saisons de 11 jours dans un seul ont dépassé le délai quand plusieurs vérifications tournaient
  // en même temps sur le même ordinateur.
  it.each([12, 13, 16])(
    "au rythme humain, ils prennent aussi la perception au jour 9 et en font naître les cellules (graine %i)",
    (seed) => {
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
    },
  );

  // Une saison par corps (graines 0, 9 et 18 : Coque, Colonie, Grand prédateur), chacune dans
  // son propre test : trois saisons de 19 jours dans un seul dépassent le délai sous couverture.
  it.each([0, 9, 18])(
    "au rythme humain, ils prennent le corps au jour 17, et ses cellules (graine %i)",
    (seed) => {
      let last: PlayerState | null = null;
      simulateHuman({
        ...HUMAN_TEN_A_DAY,
        days: 19,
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
      const chosen = state.paths.body;
      expect(chosen?.path).toBe(robotPath(seed, "body"));
      expect(chosen?.at).toBeGreaterThanOrEqual(SEASON + 16 * 86_400_000);
      const troop = BALANCE.paths.branches[robotPath(seed, "body")].troop;
      expect(state.troops[troop]).toBeGreaterThan(0);
    },
  );
});
