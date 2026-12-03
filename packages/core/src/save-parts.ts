/**
 * Des morceaux de la sauvegarde, écrits et relus à part de `player.ts` : les coffres, le
 * bouclier de nuit.
 * Comme pour tout le reste, une forme inattendue est refusée (règle B-20).
 */
import { REWARD_CHEST_KINDS } from "@o27/data";
import type { PlayerState, RewardChest } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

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

type Night = Pick<PlayerState, "nightStart" | "nightOffUntil" | "nightReadyAt">;

/** Le bouclier de nuit ; une sauvegarde d'avant le mode absent n'en a jamais réglé. */
export function readNight(raw: Readonly<Record<string, unknown>>): Night {
  return {
    nightStart: isCount(raw.nightStart) && raw.nightStart < 1440 ? raw.nightStart : null,
    nightOffUntil: isCount(raw.nightOffUntil) ? raw.nightOffUntil : 0,
    nightReadyAt: isCount(raw.nightReadyAt) ? raw.nightReadyAt : 0,
  };
}
