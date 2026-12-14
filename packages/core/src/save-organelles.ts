/**
 * Les bâtiments dans la sauvegarde (sortis de player.ts, au-dessus du plafond de lignes). Un
 * organite venu après une version de l'état y vaut 0 ; une forme inattendue est refusée
 * (règle B-20).
 */
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Les organites absents d'une sauvegarde de cette version, qui y valent alors 0. */
function absentBefore(version: number): readonly OrganelleId[] {
  return [
    ...(version < 3 ? (["nursery", "wall"] as const) : version < 5 ? (["wall"] as const) : []),
    ...(version < 9 ? (["golgi", "nucleus", "lysosome"] as const) : []),
    // Les Récepteurs sont venus après la version 11 : une sauvegarde peut ne pas les avoir.
    "receptor",
  ];
}

function readLevels(value: unknown, absent: readonly OrganelleId[]): Record<OrganelleId, number> {
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide");
  const level = (id: OrganelleId): number => {
    const entry = value[id];
    if (entry === undefined && absent.includes(id)) return 0;
    if (!isCount(entry)) throw new TypeError(`sauvegarde invalide : ${id}`);
    return entry;
  };
  return Object.fromEntries(ORGANELLE_IDS.map((id) => [id, level(id)])) as Record<
    OrganelleId,
    number
  >;
}

/**
 * Les organites d'une partie. Une partie d'avant le Noyau « hôtel de ville » reçoit son Noyau,
 * au niveau 1.
 */
export function readOrganelles(value: unknown, version: number): Record<OrganelleId, number> {
  const levels = readLevels(value, absentBefore(version));
  return levels.nucleus >= 1 ? levels : { ...levels, nucleus: 1 };
}
