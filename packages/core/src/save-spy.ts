/**
 * Ce qu'une sonde a vu, dans la sauvegarde (ADR 0146) : un rapport d'espionnage du journal. Chaque
 * champ absent veut dire « pas vu » ; une forme inattendue est refusée (règle B-20).
 */
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { writeTroops } from "./save-paths";
import type { SpySeen } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function bad(): never {
  throw new TypeError("sauvegarde invalide : espionnage");
}

/** Ce que la sonde a vu, dans un ordre de clés fixe. */
export function writeSpySeen(seen: SpySeen): Record<string, unknown> {
  return {
    level: seen.level,
    ...(seen.defense === undefined ? {} : { defense: seen.defense }),
    ...(seen.total === undefined ? {} : { total: seen.total }),
    ...(seen.loot === undefined
      ? {}
      : {
          loot: { sugar: seen.loot.sugar, bricks: seen.loot.bricks, proteins: seen.loot.proteins },
        }),
    ...(seen.cells === undefined ? {} : { cells: { low: seen.cells.low, high: seen.cells.high } }),
    ...(seen.troops === undefined ? {} : { troops: writeTroops(seen.troops) }),
    ...(seen.shieldUntil === undefined ? {} : { shieldUntil: seen.shieldUntil }),
  };
}

/** Un nombre vu, ou rien. */
function counted(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  return isCount(value) ? value : bad();
}

/** Les cellules filles vues ; une sorte de branche à zéro n'est pas écrite (`writeTroops`). */
function troopsOf(value: unknown): Record<TroopId, number> {
  if (!isRecord(value)) return bad();
  if (Object.keys(value).some((key) => !TROOP_IDS.some((id) => id === key))) return bad();
  const troops = Object.fromEntries(TROOP_IDS.map((id) => [id, 0])) as Record<TroopId, number>;
  for (const id of TROOP_IDS) troops[id] = counted(value[id]) ?? 0;
  return troops;
}

/** Des nombres vus ensemble (le butin, la fourchette de cellules) : tous, ou rien. */
function group<K extends string>(
  value: unknown,
  keys: readonly K[],
): Record<K, number> | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) return bad();
  const found = {} as Record<K, number>;
  for (const key of keys) found[key] = counted(value[key]) ?? bad();
  return found;
}

export function readSpySeen(value: unknown): SpySeen {
  if (!isRecord(value) || !isCount(value.level)) return bad();
  const defense = counted(value.defense);
  const total = counted(value.total);
  const shieldUntil = counted(value.shieldUntil);
  const { troops } = value;
  const seenLoot = group(value.loot, ["sugar", "bricks", "proteins"] as const);
  const seenCells = group(value.cells, ["low", "high"] as const);
  return {
    level: value.level,
    ...(defense === undefined ? {} : { defense }),
    ...(total === undefined ? {} : { total }),
    ...(seenLoot === undefined ? {} : { loot: seenLoot }),
    ...(seenCells === undefined ? {} : { cells: seenCells }),
    ...(troops === undefined ? {} : { troops: troopsOf(troops) }),
    ...(shieldUntil === undefined ? {} : { shieldUntil }),
  };
}
