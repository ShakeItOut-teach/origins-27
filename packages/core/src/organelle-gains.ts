import { BALANCE, ORGANELLE_IDS, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, StatId } from "@o27/data";
import {
  allianceHelpPercent,
  donationsPerDay,
  genomeLevel,
  heroHousePercent,
  houseAttackPercent,
  mutationCostPercent,
  researchSpeedPercent,
} from "./buildings";
import { crisisRate } from "./crisis";
import { openRow } from "./gene-grid";
import { trainingBonus } from "./hunt";
import { defensePower } from "./rivals";
import { spyCapacity, spyPower } from "./spy";
import {
  capacity,
  heroArmyPercent,
  maxLevelOf,
  modifierChange,
  modifierPercent,
  nucleusCap,
  nucleusPercent,
  plannedLevel,
  productionRate,
} from "./stats";
import type { PlayerState } from "./types";

type GainWhat =
  | { readonly id: "production" | "storage"; readonly resource: ResourceId }
  | { readonly id: "stat"; readonly stat: StatId }
  | {
      readonly id:
        | "birthSpeed"
        | "defense"
        | "spyLevel"
        | "probes"
        | "genePrice"
        | "evolutionLevel"
        | "researchSpeed"
        | "heroAttack"
        | "donations"
        | "help"
        | "nucleusCap"
        | "storageCap"
        | "nucleusBonus";
    };

export type OrganelleGain = GainWhat & { readonly now: number; readonly next: number | null };

interface Source {
  readonly what: GainWhat;
  readonly read: (at: PlayerState) => number;
  readonly change?: (at: PlayerState, after: PlayerState) => { now: number; next: number };
}

function atLevel(state: PlayerState, id: OrganelleId, level: number): PlayerState {
  return { ...state, organelles: { ...state.organelles, [id]: level } };
}

const STORES = ORGANELLE_IDS.filter((id) => BALANCE.organelles[id].effect.kind === "storage");
const ORDINARY = ORGANELLE_IDS.filter((id) => id !== "nucleus" && !STORES.includes(id));

function highestLevel(state: PlayerState, ids: readonly OrganelleId[]): number {
  return Math.max(...ids.map((id) => Math.min(nucleusCap(state, id), maxLevelOf(state, id))));
}

function houseAttack(state: PlayerState, home: OrganelleId): number {
  if (heroHousePercent(state, "attack") === 0) return houseAttackPercent(state);
  const bare = atLevel(state, home, 1);
  return heroArmyPercent(state, "attack") - heroArmyPercent(bare, "attack");
}

function sourcesOf(state: PlayerState, organelle: OrganelleId): readonly Source[] {
  const effect = BALANCE.organelles[organelle].effect;
  switch (effect.kind) {
    case "production": {
      const { resource } = effect;
      const read = (at: PlayerState): number => crisisRate(state, productionRate(at, resource));
      return [{ what: { id: "production", resource }, read }];
    }
    case "tapYield":
      return [];
    case "storage":
      return RESOURCE_IDS.map((resource) => ({
        what: { id: "storage", resource },
        read: (at) => capacity(at, resource),
      }));
    case "bonus": {
      const { stat } = effect;
      return [
        {
          what: { id: "stat", stat },
          read: (at) => modifierPercent(at, stat),
          change: (at, after) => modifierChange(at, after, stat),
        },
      ];
    }
    case "trainingSpeed":
      return [{ what: { id: "birthSpeed" }, read: (at) => trainingBonus(at) ?? 0 }];
    case "defense":
      return [{ what: { id: "defense" }, read: defensePower }];
    case "spy":
      return [
        { what: { id: "spyLevel" }, read: spyPower },
        { what: { id: "probes" }, read: spyCapacity },
      ];
    case "genome":
      return [
        ...(openRow(state) === null
          ? []
          : [{ what: { id: "genePrice" } as const, read: mutationCostPercent }]),
        {
          what: { id: "evolutionLevel" },
          read: (at) => Math.min(BALANCE.research.maxLevel, genomeLevel(at)),
        },
      ];
    case "research":
      return [{ what: { id: "researchSpeed" }, read: researchSpeedPercent }];
    case "heroHouse":
      return [{ what: { id: "heroAttack" }, read: (at) => houseAttack(at, organelle) }];
    case "embassy":
      return [
        { what: { id: "donations" }, read: donationsPerDay },
        { what: { id: "help" }, read: allianceHelpPercent },
      ];
    case "command":
      return [
        { what: { id: "nucleusCap" }, read: (at) => highestLevel(at, ORDINARY) },
        { what: { id: "storageCap" }, read: (at) => highestLevel(at, STORES) },
        { what: { id: "nucleusBonus" }, read: (at) => nucleusPercent(at, "attack") },
      ];
  }
}

export function soldLevel(state: PlayerState, organelle: OrganelleId): number | null {
  const sold = Math.min(plannedLevel(state, organelle) + 1, maxLevelOf(state, organelle));
  return sold > state.organelles[organelle] ? sold : null;
}

export function organelleGains(state: PlayerState, organelle: OrganelleId): OrganelleGain[] {
  const level = state.organelles[organelle];
  const sold = soldLevel(state, organelle);
  const after = sold === null ? null : atLevel(state, organelle, sold);
  return sourcesOf(state, organelle).flatMap(({ what, read, change }) => {
    if (after === null) return [{ ...what, now: read(state), next: null }];
    const { now, next } = change?.(state, after) ?? { now: read(state), next: read(after) };
    if (next === now && level === 0) return [];
    return [{ ...what, now, next: next === now ? null : next }];
  });
}
