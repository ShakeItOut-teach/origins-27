import { BALANCE } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  allianceGains,
  allianceHelpPercent,
  allianceToday,
  applyOrder,
  createPlayer,
  donationPlan,
  donationsPerDay,
  techThreshold,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS;
const TOP = BALANCE.alliance.tech.maxLevel;
const LEVELS = [0, 1, 2, 3, 4, 5];

function member(patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const born = advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 9, mitochondrion: 5, vacuole: 9 },
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 0 },
      shieldUntil: NOW + 20 * DAY_MS,
      nextRaidAt: NOW + 25 * DAY_MS,
      ...patch,
    },
    NOW,
  ).state;
  return reached(reached(born, "donations", 0), "helping", 0);
}

function reached(state: PlayerState, tech: AllianceTechId, points: number): PlayerState {
  if (state.alliance === null) throw new Error("alliance attendue");
  const alliance = {
    ...state.alliance,
    tech: { ...state.alliance.tech, [tech]: points },
    recommended: null,
    syncedAt: state.now,
  };
  return { ...state, alliance };
}

const at = (state: PlayerState, tech: AllianceTechId, level: number): PlayerState =>
  reached(state, tech, techThreshold(level));

describe("« Dons généreux » : deux dons de plus par jour et par niveau", () => {
  it("de vingt dons sans elle à trente au plus haut niveau", () => {
    expect(TOP).toBe(5);
    expect(LEVELS.map((level) => donationsPerDay(at(member(), "donations", level)))).toEqual([
      20, 22, 24, 26, 28, 30,
    ]);
    expect(donationsPerDay({ ...member(), alliance: null })).toBe(20);
  });

  it("le dernier don permis passe, le suivant non", () => {
    const state = at(member(), "donations", 2);
    const all = applyOrder(state, { type: "donate", tech: "network", count: 24 }, NOW);
    if (!all.ok) throw new Error(all.error);
    expect(allianceToday(all.state).donations).toBe(24);
    const more = applyOrder(all.state, { type: "donate", tech: "network" }, NOW);
    expect(more.ok ? null : more.error).toBe("donationsDone");
    const tooMany = applyOrder(state, { type: "donate", tech: "network", count: 25 }, NOW);
    expect(tooMany.ok ? null : tooMany.error).toBe("donationsDone");
  });

  it("le niveau gagné par un lot ouvre ses deux dons tout de suite, et le panneau les compte", () => {
    const near = reached(
      member(),
      "donations",
      techThreshold(1) - BALANCE.alliance.donation.points,
    );
    expect(donationsPerDay(near)).toBe(20);
    const plan = donationPlan(near, "donations");
    const count = plan.lots.length;
    expect(count).toBeGreaterThan(20);
    const all = applyOrder(near, { type: "donate", tech: "donations", count }, NOW);
    if (!all.ok) throw new Error(all.error);
    expect(donationsPerDay(all.state)).toBe(count);
    expect(applyOrder(all.state, { type: "donate", tech: "donations" }, NOW).ok).toBe(false);
    expect(plan.lots.at(-1)?.credits).toBe(allianceToday(all.state).donationCredits);
  });
});

describe("« Entraide vive » : l'aide des alliés retire deux points de plus par niveau", () => {
  it("de vingt pour cent sans elle à trente au plus haut niveau", () => {
    expect(LEVELS.map((level) => allianceHelpPercent(at(member(), "helping", level)))).toEqual([
      20, 22, 24, 26, 28, 30,
    ]);
    expect(allianceHelpPercent({ ...member(), alliance: null })).toBe(20);
  });

  it("l'aide qui part toute seule sur un chantier retire cette part du temps", () => {
    for (const level of [0, 3, TOP]) {
      const state = at(member(), "helping", level);
      const started = applyOrder(state, { type: "upgrade", organelle: "mitochondrion" }, NOW);
      if (!started.ok) throw new Error(started.error);
      const helped = started.events.find((event) => event.type === "buildHelped");
      if (helped?.type !== "buildHelped") throw new Error("aide attendue");
      const left = (started.state.construction?.endsAt ?? 0) - NOW;
      const share = (helped.savedMs * 100) / (left + helped.savedMs);
      expect(Math.round(share), String(level)).toBe(20 + 2 * level);
    }
  });
});

describe("ce que ces deux recherches apportent à ma cellule", () => {
  it("des dons par jour, et une part d'aide, l'une sans toucher à l'autre", () => {
    const state = member();
    expect(allianceGains(state, "donations", 3)).toEqual([{ id: "donations", amount: 6 }]);
    expect(allianceGains(state, "helping", 3)).toEqual([{ id: "help", amount: 6 }]);
    expect(allianceGains(at(state, "donations", 4), "donations", 5)).toEqual([
      { id: "donations", amount: 10 },
    ]);
    expect(allianceHelpPercent(at(state, "donations", 5))).toBe(20);
    expect(donationsPerDay(at(state, "helping", 5))).toBe(20);
  });
});
