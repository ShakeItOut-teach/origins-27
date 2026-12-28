import { REWARD_CHEST_KINDS } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import type { RewardChest } from "./types";

export function writeChests(chests: readonly RewardChest[]): readonly RewardChest[] {
  return chests.map((chest) => ({
    kind: chest.kind,
    at: chest.at,
    level: chest.level,
    sugar: chest.sugar,
    bricks: chest.bricks,
    proteins: chest.proteins,
    energy: chest.energy,
    boosts: chest.boosts,
    ...(chest.heroChests === undefined ? {} : { heroChests: chest.heroChests }),
  }));
}

export function readChests(value: unknown): RewardChest[] {
  if (!Array.isArray(value)) throw new TypeError("sauvegarde invalide : coffres");
  return value.map((entry: unknown) => {
    if (!isRecord(entry)) throw new TypeError("sauvegarde invalide : coffre");
    const kind = REWARD_CHEST_KINDS.find((id) => id === entry.kind);
    const { at, level, sugar, bricks, proteins, energy, boosts, heroChests } = entry;
    if (
      kind === undefined ||
      !isCount(at) ||
      !isCount(level) ||
      !isCount(sugar) ||
      !isCount(bricks) ||
      !isCount(proteins) ||
      !isCount(energy) ||
      !isCount(boosts) ||
      !(heroChests === undefined || (isCount(heroChests) && heroChests > 0))
    ) {
      throw new TypeError("sauvegarde invalide : coffre");
    }
    const chest = { kind, at, level, sugar, bricks, proteins, energy, boosts };
    return heroChests === undefined ? chest : { ...chest, heroChests };
  });
}
