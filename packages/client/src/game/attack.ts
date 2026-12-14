/**
 * L'attaque qui approche, telle que la montrent la bande du haut et sa fiche (ADR 0101) : le
 * temps qui reste, et ce que le joueur en sait. Le moteur ne fixe l'attaquant qu'au combat :
 * d'ici là, la fiche le dit.
 */
import { playerCell } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { noteGesture } from "./gestures";
import { requestMapFocus } from "./mapFocus";
import { formatDuration, translate } from "./text";
import type { Lang } from "./text";

export interface AttackFact {
  readonly label: string;
  readonly value: string;
  /** Un chiffre : il s'écrit en Plex Mono (charte G-41). */
  readonly number: boolean;
}

/** Le temps avant l'attaque, « 5 min 12 », jamais négatif. */
export function attackLeft(at: number, now: number, lang: Lang): string {
  return formatDuration(at - now, lang);
}

/** Les lignes de la fiche, dans l'ordre de lecture : qui, puis l'arrivée. */
export function attackFacts(at: number, now: number, lang: Lang): readonly AttackFact[] {
  return [
    {
      label: translate(lang, "attack.who"),
      value: translate(lang, "attack.whoAtFight"),
      number: false,
    },
    { label: translate(lang, "attack.arrival"), value: attackLeft(at, now, lang), number: true },
  ];
}

/**
 * Un toucher sur la bande : l'océan s'ouvre, centré sur la cellule du joueur, là où l'attaque
 * arrive ; puis la fiche. Le geste est compté (règle C-17).
 */
export function openAttack(state: PlayerState, openSheet: () => void): void {
  noteGesture("attackBand");
  requestMapFocus(playerCell(state));
  openSheet();
}
