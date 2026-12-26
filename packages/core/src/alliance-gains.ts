import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { AllianceTechId, ResourceId, StatId } from "@o27/data";
import { allianceView, techThreshold } from "./banners";
import { allianceHelpPercent, donationsPerDay } from "./cooperation";
import { crisisRate } from "./crisis";
import { upkeepRate } from "./hunt";
import { partyCarry } from "./loot";
import { defensePower, reinforcements } from "./rivals";
import { capacity, modifierPercent, productionRate, withAttackBonus } from "./stats";
import { aliveParty, troopForce } from "./troop-force";
import { HOUR_MS } from "./types";
import type { PlayerState } from "./types";

const HOUR_MINUTES = 60;

type GainWhat =
  | { readonly id: "production" | "storage"; readonly resource: ResourceId }
  | {
      readonly id:
        | "attack"
        | "defense"
        | "reinforcements"
        | "carry"
        | "upkeep"
        | "buildTime"
        | "travelTime"
        | "donations"
        | "help";
    };

export type AllianceGain = GainWhat & { readonly amount: number };

interface Source {
  readonly what: GainWhat;
  readonly read: (at: PlayerState) => number;
}

const production = (resource: ResourceId): Source => ({
  what: { id: "production", resource },
  read: (at) => crisisRate(at, productionRate(at, resource)) * HOUR_MS,
});
const minutes = (stat: "buildTime" | "travelTime"): Source => ({
  what: { id: stat },
  read: (at) => (HOUR_MINUTES * modifierPercent(at, stat)) / 100,
});

const SOURCES: Readonly<Partial<Record<StatId, readonly Source[]>>> = {
  sugarProduction: [production("sugar")],
  bricksProduction: [production("bricks")],
  storage: RESOURCE_IDS.map((resource) => ({
    what: { id: "storage", resource },
    read: (at) => capacity(at, resource),
  })),
  buildTime: [minutes("buildTime")],
  travelTime: [minutes("travelTime")],
  attack: [{ what: { id: "attack" }, read: (at) => withAttackBonus(at, troopForce(at).attack) }],
  defense: [{ what: { id: "defense" }, read: defensePower }],
  carry: [{ what: { id: "carry" }, read: (at) => partyCarry(at, aliveParty(at)) }],
  upkeep: [{ what: { id: "upkeep" }, read: (at) => upkeepRate(at) * HOUR_MS }],
};
const COOPERATION: Readonly<Partial<Record<AllianceTechId, Source>>> = {
  reinforcements: { what: { id: "reinforcements" }, read: (at) => reinforcements(at, at.now) },
  donations: { what: { id: "donations" }, read: donationsPerDay },
  helping: { what: { id: "help" }, read: allianceHelpPercent },
};

function atLevel(state: PlayerState, tech: AllianceTechId, level: number): PlayerState {
  const view = allianceView(state);
  if (state.alliance === null || view === null) return state;
  const pool = { ...view.tech, [tech]: techThreshold(level) };
  return {
    ...state,
    alliance: { ...state.alliance, tech: pool, recommended: null, syncedAt: state.now },
  };
}

export function allianceGains(
  state: PlayerState,
  tech: AllianceTechId,
  level: number,
): readonly AllianceGain[] {
  const { stats } = BALANCE.alliance.techs[tech];
  const sources = [
    ...stats.flatMap((stat) => SOURCES[stat] ?? []),
    ...[COOPERATION[tech] ?? []].flat(),
  ];
  const without = atLevel(state, tech, 0);
  const reached = atLevel(state, tech, level);
  return sources.map(({ what, read }) => ({ ...what, amount: read(reached) - read(without) }));
}
