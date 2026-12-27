/**
 * L'attaque qui approche, telle que la montrent la bande du haut et sa fiche (ADR 0102) : le
 * temps qui reste, et qui attaque. Le moteur fixe l'attaquant dès l'annonce (ADR 0105).
 */
import { playerCell } from "@o27/core";
import type { OrganismName, PlayerState } from "@o27/core";
import { noteGesture } from "./gestures";
import { requestMapCenter } from "./mapFocus";
import { organismName } from "./organismName";
import { formatDuration, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export interface AttackFact {
  readonly label: string;
  readonly value: string;
  /** Un chiffre : il s'écrit en Plex Mono (charte G-39). */
  readonly number: boolean;
}

/** Le temps avant l'attaque, « 5 min 12 », jamais négatif. */
export function attackLeft(at: number, now: number, lang: Lang): string {
  return formatDuration(at - now, lang);
}

/**
 * Les lignes de la fiche, dans l'ordre de lecture : qui (le rival annoncé), puis l'arrivée. Sans
 * annonce dans l'état (une partie qui n'a pas encore été rattrapée), la ligne « Qui » n'est pas
 * écrite plutôt que de dire une chose fausse.
 */
export function attackFacts(
  at: number,
  now: number,
  lang: Lang,
  who: OrganismName | null,
): readonly AttackFact[] {
  const arrival = {
    label: translate(lang, "attack.arrival"),
    value: attackLeft(at, now, lang),
    number: true,
  };
  if (who === null || who === "") return [arrival];
  return [
    { label: translate(lang, "attack.who"), value: organismName(lang, who), number: false },
    arrival,
  ];
}

/**
 * Un toucher sur la bande : l'océan s'ouvre, centré sur la cellule du joueur, là où l'attaque
 * arrive, sans marque ; puis la fiche. Avant l'océan (palier 6), la fiche s'ouvre seule, là où
 * l'on est : aucune demande ne reste en attente. Le geste est compté (règle C-17).
 */
export function openAttack(state: PlayerState, openSheet: () => void): void {
  noteGesture("attackBand");
  if (isVisible("worldMap", state.tier)) requestMapCenter(playerCell(state));
  openSheet();
}

/** Durée du filet fin après un coup reçu. */
export const ALARM_FLASH_MS = 6000;

/**
 * Le filet de l'écran : épais pour une attaque annoncée, posé avec sa bande ; fin pour une frappe
 * du Léviathan qui approche ou un coup reçu ; rien sinon (ADR 0102, choix 15A).
 */
export function screenAlarm(
  attack: boolean,
  strikeSoon: boolean,
  hit: boolean,
): "thick" | "thin" | null {
  if (attack) return "thick";
  return strikeSoon || hit ? "thin" : null;
}
