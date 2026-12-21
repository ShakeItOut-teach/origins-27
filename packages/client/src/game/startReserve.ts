/**
 * La réserve de départ à l'écran (ADR 0141, tâche RD-01) : la ligne de la fiche d'une ressource
 * qui dit le temps de production que la réserve garde en plus, et l'annonce de la veille de sa
 * fin. Aucune règle de jeu ici : le moteur dit si la réserve garde plus que l'ordinaire
 * (`capacity`, `ordinaryCapacity`), les deux chiffres se lisent dans `BALANCE.startReserve`.
 * La refonte v3 peut reprendre ces deux fonctions telles quelles.
 */
import { capacity, ordinaryCapacity, seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, RESOURCE_IDS, SEASON_DAYS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

/** La réserve de cette ressource garde-t-elle, en ce moment, plus que la réserve ordinaire ? */
function holdsMore(state: PlayerState, id: ResourceId): boolean {
  return capacity(state, id) > ordinaryCapacity(state, id);
}

/**
 * « +7 h de production jusqu'à la fin du jour 10 », tant que la réserve de cette ressource garde
 * plus que l'ordinaire ; `null` sinon (protéines, ressource pas encore produite, après le jour 10).
 */
export function startReserveLine(state: PlayerState, id: ResourceId, lang: Lang): string | null {
  if (!holdsMore(state, id)) return null;
  return fillText(translate(lang, "resource.sheet.startReserve"), {
    h: String(BALANCE.startReserve.hours),
    d: String(BALANCE.startReserve.lastDay),
  });
}

/**
 * L'annonce de la veille : le dernier jour de la réserve de départ, « Demain, votre réserve
 * revient à sa taille ordinaire. » ; `null` les autres jours, si aucune réserve ne garde plus que
 * l'ordinaire, ou si la saison ferme avant le lendemain.
 */
export function startReserveEndNotice(state: PlayerState, lang: Lang): string | null {
  const last = BALANCE.startReserve.lastDay;
  if (last >= SEASON_DAYS || seasonDay(state, state.now) !== last) return null;
  if (!RESOURCE_IDS.some((id) => holdsMore(state, id))) return null;
  return translate(lang, "resource.reserveEndsTomorrow");
}

/**
 * Ce que dit le repère des événements : l'annonce de la veille (`reserveEnd`) et, s'il y en a une,
 * la prochaine ouverture ; il s'ouvre de lui-même (`wake`) le jour de l'annonce. `null` : rien à
 * dire, pas de repère.
 */
export function eventsNote(
  state: PlayerState,
  lang: Lang,
  upcoming: boolean,
): { readonly reserveEnd: string | null; readonly wake: boolean } | null {
  const reserveEnd = startReserveEndNotice(state, lang);
  if (!upcoming && reserveEnd === null) return null;
  return { reserveEnd, wake: reserveEnd !== null };
}
