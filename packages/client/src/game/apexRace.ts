/**
 * La course à l'APEX en chiffres (BP-04) : « l'APEX c'est le 20 sur 20 ». Le moteur dit quels
 * organites manquent ; ce fichier en tire la jauge : combien sont au niveau, sur combien. Aucune
 * règle ici : tout vient de `core` (règle F-01).
 */
import { apexNeeds } from "@o27/core";
import type { OrganelleNeed, PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";

export interface ApexPath {
  /** Les organites déjà au niveau de l'APEX. */
  readonly done: number;
  /** Tous les organites de la cellule. */
  readonly total: number;
  /** Le niveau que l'APEX demande à chacun. */
  readonly level: number;
  /** Ceux qui manquent, le moins avancé d'abord, chacun avec le niveau qu'il lui faut. */
  readonly missing: readonly OrganelleNeed[];
}

/** Où en est le joueur sur le chemin de l'APEX, même quand la zone le retient encore. */
export function apexPath(state: PlayerState): ApexPath {
  const missing = apexNeeds(state);
  return {
    done: ORGANELLE_IDS.length - missing.length,
    total: ORGANELLE_IDS.length,
    level: BALANCE.apex.allBuildingsLevel,
    missing,
  };
}
