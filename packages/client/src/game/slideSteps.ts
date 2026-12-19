/**
 * Ce que la lame montre de ses organites (ADR 0134) : où en est le chantier (« le chantier
 * vivant », la gravure s'encre au rythme du minuteur). Aucune règle ici : on demande au moteur
 * combien dure un niveau.
 */
import { levelDuration } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";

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
