/**
 * Le détail d'un combat dans la sauvegarde, écrit et relu à part de `player.ts` : les deux camps,
 * leurs lignes, et la case de l'autre camp à l'instant du combat (ADR 0063). Une forme
 * inattendue est refusée (règle B-20) ; un rapport d'avant, sans case, sans héros ni niveau de
 * Paroi (ADR 0146), se relit tel quel.
 */
import { HERO_IDS, PREY_KINDS, TROOP_IDS } from "@o27/data";
import type {
  Battle,
  BattleHero,
  BattleLead,
  BattleLine,
  BattleLineKey,
  BattleSide,
  BattleTroop,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Une case de l'océan : deux entiers, dans les bornes de l'ordre de déplacement. */
function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 999;
}

/** La case de l'autre camp, recopiée ; rien si elle est absente (rapport d'avant). */
function foeAtOf(value: unknown): Pick<Battle, "foeAt"> {
  if (value === undefined) return {};
  if (!isRecord(value) || !isCoord(value.x) || !isCoord(value.y)) return bad();
  return { foeAt: { x: value.x, y: value.y } };
}

/** Le héros d'un camp (ADR 0146), recopié ; rien s'il est absent (rapport d'avant, ou sans héros). */
export function heroOf(value: unknown, bad: () => never): { hero?: BattleHero } {
  if (value === undefined) return {};
  if (!isRecord(value)) return bad();
  const hero = HERO_IDS.find((id) => id === value.hero);
  const { level, stars, percent } = value;
  const isPercent = typeof percent === "number" && Number.isSafeInteger(percent);
  if (hero === undefined || !isCount(level) || level < 1 || !isCount(stars) || !isPercent) {
    return bad();
  }
  return { hero: { hero, level, stars, percent } };
}

/** Le héros d'un camp ou d'une attaque en route, dans un ordre de clés fixe ; rien sans héros. */
export function writeHero(hero: BattleHero | undefined): { hero?: BattleHero } {
  if (hero === undefined) return {};
  return { hero: { hero: hero.hero, level: hero.level, stars: hero.stars, percent: hero.percent } };
}

export function readLead(value: Record<string, unknown>, bad: () => never): BattleLead {
  const { hero } = heroOf(value.hero, bad);
  if (value.noHero === undefined) return hero === undefined ? {} : { hero };
  return value.noHero === true && hero === undefined ? { noHero: true } : bad();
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
      ...lineNumbers(item, item.key),
    })),
    total: entry.total,
    lossPercent: entry.lossPercent,
    ...writeHero(entry.hero),
    ...(entry.noHero === undefined ? {} : { noHero: entry.noHero }),
  });
  return {
    mine: battle.mine,
    attacker: writeSide(battle.attacker),
    defender: writeSide(battle.defender),
    attackerWon: battle.attackerWon,
    kind: battle.kind,
    ...(battle.foeAt === undefined ? {} : { foeAt: { x: battle.foeAt.x, y: battle.foeAt.y } }),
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

type LineNumbers = { -readonly [K in "level" | "lost" | "hundredths"]?: number };

const LINE_NUMBERS = [
  ["level", ["wall"]],
  ["lost", ["reinforcements"]],
  ["hundredths", ["attackBonus", "defenseBonus"]],
] as const satisfies readonly (readonly [keyof LineNumbers, readonly BattleLineKey[]])[];

function lineNumbers(
  entry: Readonly<Partial<Record<keyof LineNumbers, unknown>>>,
  key: BattleLineKey,
): LineNumbers {
  const numbers: LineNumbers = {};
  for (const [name, keys] of LINE_NUMBERS) {
    const value = entry[name];
    if (value === undefined) continue;
    const fits = keys.some((one) => one === key);
    if (!fits || !isInteger(value) || (name !== "hundredths" && value < 0)) return bad();
    numbers[name] = value;
  }
  return numbers;
}

function bad(): never {
  throw new TypeError("sauvegarde invalide : détail du combat");
}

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
    const { value: amount, percent, name } = entry;
    if (key === undefined || !isInteger(amount) || !isInteger(percent)) return bad();
    if (name !== undefined && (typeof name !== "string" || name.length > 60)) return bad();
    return {
      key,
      value: amount,
      percent,
      ...(name === undefined ? {} : { name }),
      ...lineNumbers(entry, key),
    };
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
      ...readLead(entry, bad),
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
    ...foeAtOf(value.foeAt),
  };
}
