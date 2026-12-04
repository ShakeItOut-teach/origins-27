/**
 * Le détail d'un combat dans la sauvegarde, écrit et relu à part de `player.ts` : les deux camps
 * et leurs lignes. Une forme inattendue est refusée (règle B-20).
 */
import { PREY_KINDS, TROOP_IDS } from "@o27/data";
import type { Battle, BattleLine, BattleLineKey, BattleSide, BattleTroop } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Le détail d'un combat, dans un ordre de clés fixe. */
export function writeBattle(battle: Battle): Battle {
  const writeSide = (entry: BattleSide): BattleSide => ({
    troops: entry.troops.map((troop) => ({
      troop: troop.troop,
      count: troop.count,
      each: troop.each,
      strong: troop.strong,
      lost: troop.lost,
    })),
    lines: entry.lines.map((item) => ({
      key: item.key,
      value: item.value,
      percent: item.percent,
      ...(item.name === undefined ? {} : { name: item.name }),
    })),
    total: entry.total,
    lossPercent: entry.lossPercent,
  });
  return {
    mine: battle.mine,
    attacker: writeSide(battle.attacker),
    defender: writeSide(battle.defender),
    attackerWon: battle.attackerWon,
    kind: battle.kind,
  };
}

const BATTLE_LINES: readonly BattleLineKey[] = [
  "guard",
  "weakened",
  "attackBonus",
  "strike",
  "rivalAttack",
  "wall",
  "defenseBonus",
  "reinforcements",
];

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

/** Relit le détail d'un combat venu d'ailleurs (le fil d'alliance) ; `null` s'il est mal formé. */
export function parseBattle(value: unknown): Battle | null {
  try {
    return readBattle(value);
  } catch {
    return null;
  }
}

export function readBattle(value: unknown): Battle {
  const bad = (): never => {
    throw new TypeError("sauvegarde invalide : détail du combat");
  };
  const readTroop = (entry: unknown): BattleTroop => {
    if (!isRecord(entry)) return bad();
    const troop = TROOP_IDS.find((id) => id === entry.troop);
    const { count, each, strong, lost } = entry;
    if (troop === undefined || !isCount(count) || !isCount(each) || !isCount(lost)) return bad();
    if (typeof strong !== "boolean") return bad();
    return { troop, count, each, strong, lost };
  };
  const readLine = (entry: unknown): BattleLine => {
    if (!isRecord(entry)) return bad();
    const key = BATTLE_LINES.find((id) => id === entry.key);
    const { value: amount, percent } = entry;
    if (key === undefined || !isInteger(amount) || !isInteger(percent)) return bad();
    const { name } = entry;
    if (name === undefined) return { key, value: amount, percent };
    if (typeof name !== "string" || name.length > 60) return bad();
    return { key, value: amount, percent, name };
  };
  const readSide = (entry: unknown): BattleSide => {
    if (!isRecord(entry) || !Array.isArray(entry.troops) || !Array.isArray(entry.lines)) {
      return bad();
    }
    const { total, lossPercent } = entry;
    if (!isInteger(total) || (lossPercent !== null && !isCount(lossPercent))) return bad();
    return {
      troops: entry.troops.map(readTroop),
      lines: entry.lines.map(readLine),
      total,
      lossPercent,
    };
  };
  if (!isRecord(value)) return bad();
  const { mine, attackerWon } = value;
  const kind = value.kind === null ? null : PREY_KINDS.find((id) => id === value.kind);
  if ((mine !== "attacker" && mine !== "defender") || typeof attackerWon !== "boolean") {
    return bad();
  }
  if (kind === undefined) return bad();
  return {
    mine,
    attacker: readSide(value.attacker),
    defender: readSide(value.defender),
    attackerWon,
    kind,
  };
}
