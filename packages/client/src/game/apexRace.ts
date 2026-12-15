/**
 * La course à l'APEX en chiffres (BP-04) : « l'APEX c'est le 20 sur 20 ». Le moteur dit quels
 * organites manquent ; ce fichier en tire la jauge (combien sont au niveau, sur combien) et dit si
 * le joueur peut partir maintenant. Aucune règle ici : tout vient de `core` (règle F-01).
 */
import { apexNeeds, apexOffer, heroUnit, tournamentEntry } from "@o27/core";
import type { OrganelleNeed, PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, RESOURCE_IDS } from "@o27/data";
import type { TextKey } from "@o27/data";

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

/**
 * Le joueur peut sortir des eaux maintenant : rien ne le retient (palier, zone, organites, sortie
 * en cours) et il a de quoi payer. C'est ce que le moteur accepterait de l'ordre (test) ; la
 * pastille ne s'allume que là, et le bouton aussi : une pastille, une action possible.
 */
export function apexReady(state: PlayerState): boolean {
  const offer = apexOffer(state);
  return (
    offer.blocked === null && RESOURCE_IDS.every((id) => state.resources[id] >= offer.cost[id])
  );
}

/**
 * Ce que la fiche dit du tournoi des APEX, qui se joue à la fermeture (ADR 0111 ; spécification
 * du tournoi, partie 3, point 1). Qui y entre, le moteur le dit (`tournamentEntry`) ; la lignée y
 * entrera telle qu'elle sera alors, le compagnon nommé seulement s'il combattra (`heroUnit`).
 */
export function tournamentNote(state: PlayerState): TextKey {
  if (tournamentEntry(state) === null) return "apex.tournamentAhead";
  return heroUnit(state) === null ? "apex.tournamentLandedAlone" : "apex.tournamentLanded";
}
