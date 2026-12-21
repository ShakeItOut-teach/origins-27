/**
 * Ce que la lame montre de ses organites (ADR 0134) : où en est le chantier (« le chantier
 * vivant », la gravure s'encre au rythme du minuteur) et le prochain pas, la seule carte sous la
 * lame. Aucune règle ici : on demande au moteur ce qu'il accepterait, et combien dure un niveau.
 */
import { applyOrder, levelDuration, plannedLevel } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { isOrganelleOpen } from "./unlock";

/**
 * La part faite du chantier de cet organite, de 0 à 1 ; `null` s'il n'est pas en chantier. Un
 * chantier aidé (l'alliance raccourcit sa fin) avance d'un coup : la gravure le montre.
 */
export function buildProgress(state: PlayerState, id: OrganelleId): number | null {
  const construction = state.construction;
  if (construction?.organelle !== id) return null;
  const total = levelDuration(state, id, construction.toLevel);
  if (total <= 0) return 1;
  const done = 1 - (construction.endsAt - state.now) / total;
  return Math.min(1, Math.max(0, done));
}

/** Le prochain pas : l'organite à bâtir ou à monter, et le niveau qu'il atteindra. */
export interface NextStep {
  readonly id: OrganelleId;
  readonly toLevel: number;
  /** Pas encore bâti : « Construire » ; sinon « Améliorer ». */
  readonly build: boolean;
}

/**
 * Le moteur accepterait-il de bâtir ou de monter cet organite maintenant (payé, ouvert, une place
 * dans la file) ? « Bâtir » seulement s'il n'est ni bâti ni en chantier, comme la fiche et le
 * moteur : un premier chantier en cours ou en file se poursuit par « Améliorer ».
 */
export function canStep(state: PlayerState, id: OrganelleId): boolean {
  if (!isOrganelleOpen(id, state.tier)) return false;
  const type = plannedLevel(state, id) === 0 ? "build" : "upgrade";
  return applyOrder(state, { type, organelle: id }, state.now).ok;
}

/**
 * Le prochain pas utile : parmi les organites que le moteur accepterait de bâtir ou de monter
 * maintenant (payé, ouvert, une place dans la file), le plus bas d'abord, pour que la cellule
 * grandisse d'un bloc ; à égalité, l'ordre de la table. Rien à faire : `null`, et la carte se tait
 * (elle ne redit jamais ce qu'un onglet signale déjà).
 */
export function nextStep(state: PlayerState): NextStep | null {
  let best: NextStep | null = null;
  let bestLevel = Number.POSITIVE_INFINITY;
  for (const id of ORGANELLE_IDS) {
    if (!canStep(state, id)) continue;
    const level = state.organelles[id];
    const planned = plannedLevel(state, id);
    if (planned < bestLevel) {
      best = { id, toLevel: planned + 1, build: level === 0 && planned === 0 };
      bestLevel = planned;
    }
  }
  return best;
}
