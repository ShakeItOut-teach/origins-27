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
  }));
}

export function readChests(value: unknown): RewardChest[] {
  if (!Array.isArray(value)) throw new TypeError("sauvegarde invalide : coffres");
  return value.map((entry: unknown) => {
    if (!isRecord(entry)) throw new TypeError("sauvegarde invalide : coffre");
    const kind = REWARD_CHEST_KINDS.find((id) => id === entry.kind);
    const { at, level, sugar, bricks, proteins, energy, boosts } = entry;
    if (
      kind === undefined ||
      !isCount(at) ||
      !isCount(level) ||
      !isCount(sugar) ||
      !isCount(bricks) ||
      !isCount(proteins) ||
      !isCount(energy) ||
      !isCount(boosts)
    ) {
      throw new TypeError("sauvegarde invalide : coffre");
    }
    return { kind, at, level, sugar, bricks, proteins, energy, boosts };
  });
}
