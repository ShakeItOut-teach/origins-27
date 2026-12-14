/**
 * Les bâtiments dans la sauvegarde (sortis de player.ts, au-dessus du plafond de lignes). La
 * version 23 de l'état ajoute le Plasmide, le Réticulum, le Symbiosome et les Jonctions
 * (ADR 0104) : une partie plus ancienne les reçoit au niveau 1 si elle a déjà atteint leur
 * palier, pour ne rien retirer à une partie en cours (compagnon, alliance, évolutions), et au
 * niveau 0 sinon. Une forme inattendue est refusée (règle B-20).
 */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";

/** Les bâtiments venus avec la version 23 de l'état. */
export const LATER_BUILDINGS: readonly OrganelleId[] = [
  "plasmid",
  "reticulum",
  "symbiosome",
  "junctions",
];

const FIRST_VERSION_WITH_BUILDINGS = 23;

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

/** Ce qu'une partie d'avant la version 23 reçoit d'un bâtiment nouveau, d'après son palier. */
export function migratedLevel(organelle: OrganelleId, tier: number): number {
  return tier >= BALANCE.organelles[organelle].tier ? 1 : 0;
}

function readLevels(
  value: unknown,
  version: number,
  tier: number,
  absent: readonly OrganelleId[],
): Record<OrganelleId, number> {
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : organites");
  const level = (id: OrganelleId): number => {
    if (version < FIRST_VERSION_WITH_BUILDINGS && LATER_BUILDINGS.includes(id)) {
      return migratedLevel(id, tier);
    }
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
export function readOrganelles(
  value: unknown,
  version: number,
  tier: number,
): Record<OrganelleId, number> {
  const levels = readLevels(value, version, tier, absentBefore(version));
  return levels.nucleus >= 1 ? levels : { ...levels, nucleus: 1 };
}

/**
 * Les organites du cliché de présence (version 21 et après). Les bâtiments nouveaux y prennent
 * le niveau que la partie reçoit (`tier` est celui de la partie) : le bilan d'absence ne les
 * raconte pas comme bâtis pendant l'absence.
 */
export function readPresenceOrganelles(
  value: unknown,
  version: number,
  tier: number,
): Record<OrganelleId, number> {
  return readLevels(value, version, tier, []);
}
