/**
 * Des morceaux de la sauvegarde, écrits et relus à part de `player.ts` : la case propre et le
 * déplacement en cours (R-141, version 12 de l'état), les coffres, le bouclier de nuit.
 * Comme pour tout le reste, une forme inattendue est refusée (règle B-20).
 */
import { REWARD_CHEST_KINDS } from "@o27/data";
import type { CellMove, OceanCell, PlayerState, RewardChest } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Une coordonnée de case : un entier, dans les bornes de l'ordre de déplacement. */
function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 999;
}

function writeChests(chests: readonly RewardChest[]): readonly RewardChest[] {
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

function readChests(value: unknown): RewardChest[] {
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

type Rewards = Pick<PlayerState, "chests">;

export function writeRewards(state: PlayerState): Rewards {
  return { chests: writeChests(state.chests) };
}

/** Une sauvegarde d'avant les coffres n'en a simplement aucun. */
export function readRewards(raw: Readonly<Record<string, unknown>>): Rewards {
  return { chests: raw.chests === undefined ? [] : readChests(raw.chests) };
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

type Where = Pick<PlayerState, "place" | "move">;

export function writeWhere(state: PlayerState): Where {
  const { place, move } = state;
  return {
    place: place === null ? null : { x: place.x, y: place.y },
    move:
      move === null
        ? null
        : { x: move.x, y: move.y, startsAt: move.startsAt, arrivesAt: move.arrivesAt },
  };
}

function readCell(value: unknown): OceanCell | null {
  if (value === null) return null;
  if (!isRecord(value) || !isCoord(value.x) || !isCoord(value.y)) {
    throw new TypeError("sauvegarde invalide : case");
  }
  return { x: value.x, y: value.y };
}

function readMove(value: unknown): CellMove | null {
  if (value === null) return null;
  const cell = readCell(value);
  if (cell === null || !isRecord(value)) throw new TypeError("sauvegarde invalide : trajet");
  const { startsAt, arrivesAt } = value;
  if (!isCount(startsAt) || !isCount(arrivesAt) || arrivesAt < startsAt) {
    throw new TypeError("sauvegarde invalide : trajet");
  }
  return { ...cell, startsAt, arrivesAt };
}

/**
 * La case propre et le trajet en cours. Avant la version 12, aucun déplacement n'existait :
 * la cellule est à la case habituelle de sa place, rien n'est en route.
 */
export function readWhere(raw: Readonly<Record<string, unknown>>, version: number): Where {
  if (version < 12) return { place: null, move: null };
  return { place: readCell(raw.place), move: readMove(raw.move) };
}
