import { ALLIANCE_TECH_IDS, BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  allianceGains,
  allianceView,
  capacity,
  createPlayer,
  defensePower,
  partyOf,
  productionRate,
  techThreshold,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS;
const HOUR = 3_600_000;

function member(patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 6, mitochondrion: 9, ribosome: 9, vacuole: 9 },
      resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 10 * MICRO },
      troops: partyOf({ hunter: 200, armored: 100 }),
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
      ...patch,
    },
    NOW,
  ).state;
}

function at(state: PlayerState, tech: "network" | "reserves" | "membrane", level: number) {
  const view = allianceView(state);
  if (state.alliance === null || view === null) throw new Error("alliance attendue");
  const alliance = {
    ...state.alliance,
    tech: { ...view.tech, [tech]: techThreshold(level) },
    recommended: null,
    syncedAt: state.now,
  };
  return { ...state, alliance };
}

describe("ce qu'une recherche de l'alliance apporte à ma cellule", () => {
  it("c'est la différence entre ma cellule avec et sans elle", () => {
    const state = member();
    const [sugar, bricks] = allianceGains(state, "network", 3);
    for (const [gain, resource] of [
      [sugar, "sugar"],
      [bricks, "bricks"],
    ] as const) {
      const change =
        productionRate(at(state, "network", 3), resource) -
        productionRate(at(state, "network", 0), resource);
      expect(gain).toEqual({ id: "production", resource, amount: change * HOUR });
      expect(change).toBeGreaterThan(0);
    }
    expect(allianceGains(state, "reserves", 2)[0]).toEqual({
      id: "storage",
      resource: "sugar",
      amount:
        capacity(at(state, "reserves", 2), "sugar") - capacity(at(state, "reserves", 0), "sugar"),
    });
    expect(allianceGains(state, "membrane", 5)).toEqual([
      {
        id: "defense",
        amount: defensePower(at(state, "membrane", 5)) - defensePower(at(state, "membrane", 0)),
      },
    ]);
  });

  it("chaque recherche a son gain, plus grand à chaque niveau, et rien au niveau 0", () => {
    const state = member();
    const lower = new Set(["upkeep", "buildTime", "travelTime"]);
    for (const tech of ALLIANCE_TECH_IDS) {
      expect(allianceGains(state, tech, 0).length, tech).toBeGreaterThan(0);
      let before = 0;
      for (let level = 1; level <= BALANCE.alliance.tech.maxLevel; level++) {
        for (const gain of allianceGains(state, tech, level)) {
          const size = lower.has(gain.id) ? -gain.amount : gain.amount;
          expect(size, `${tech} ${String(level)} ${gain.id}`).toBeGreaterThan(0);
        }
        const [first] = allianceGains(state, tech, level);
        expect(Math.abs(first?.amount ?? 0), tech).toBeGreaterThan(before);
        before = Math.abs(first?.amount ?? 0);
      }
      for (const gain of allianceGains(state, tech, 0)) expect(gain.amount).toBe(0);
    }
  });

  it("sans cellule fille, l'attaque, le butin et l'entretien ne rapportent rien", () => {
    const state = member({ troops: partyOf() });
    for (const tech of ["pack", "looting", "sharedUpkeep"] as const) {
      expect(allianceGains(state, tech, 3).map((gain) => gain.amount)).toEqual([0]);
    }
  });

  it("les dons des autres humains, versés à la recherche conseillée, ne faussent pas le calcul", () => {
    const state = member();
    const { alliance } = state;
    if (alliance === null) throw new Error("alliance attendue");
    for (const recommended of ["network", "membrane"] as const) {
      const other = { ...state, alliance: { ...alliance, recommended } };
      expect(allianceGains(other, "membrane", 2)).toEqual(allianceGains(state, "membrane", 2));
    }
  });
});
