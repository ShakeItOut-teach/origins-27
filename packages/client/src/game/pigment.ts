/**
 * Le nuancier de la cellule (ADR 0075) : le pigment proposé à la naissance, les couleurs de la
 * pastille et du lavis (des jetons de `tokens.css`), et ce qu'on en mesure (règle C-17).
 */
import { PIGMENT_HUES, PIGMENT_IDS } from "@o27/data";
import type { Gesture, Order, PIGMENT_GESTURES, PigmentId, TextKey } from "@o27/data";
import { noteGesture } from "./gestures";

/** L'écart entre deux teintes, sur le cercle des couleurs : de 0 à 180. */
function hueGap(a: number, b: number): number {
  const gap = Math.abs(a - b) % 360;
  return Math.min(gap, 360 - gap);
}

/**
 * Le pigment proposé d'office : le plus proche de la teinte que la cellule a déjà. Qui ne touche
 * à rien garde ainsi presque la couleur qu'il aurait eue. À égalité, le premier du nuancier.
 */
export function nearestPigment(hue: number): PigmentId {
  let best: PigmentId = PIGMENT_IDS[0];
  for (const id of PIGMENT_IDS) {
    if (hueGap(PIGMENT_HUES[id], hue) < hueGap(PIGMENT_HUES[best], hue)) best = id;
  }
  return best;
}

/** Le nom du jeton de chaque pigment dans `tokens.css` (`--pigment-…`). */
export const PIGMENT_TOKEN: Readonly<Record<PigmentId, string>> = {
  madder: "--pigment-madder",
  ochre: "--pigment-ochre",
  sapGreen: "--pigment-sap-green",
  verdigris: "--pigment-verdigris",
  cobalt: "--pigment-cobalt",
  violet: "--pigment-violet",
};

/** La couleur de la pastille du nuancier, sur le papier : un pigment d'aquarelle, mat. */
export function swatchColor(id: PigmentId): string {
  return `var(${PIGMENT_TOKEN[id]})`;
}

/** Le bord de la pastille, où l'aquarelle sèche plus foncée. */
export function swatchEdge(id: PigmentId): string {
  return `var(${PIGMENT_TOKEN[id]}-edge)`;
}

/** Le lavis de la cellule sur la planche noire de la page de naissance. */
export function washColor(id: PigmentId): string {
  return `var(${PIGMENT_TOKEN[id]}-wash)`;
}

/** Le nom de chaque geste du nuancier, sur l'écran du gardien. */
export const PIGMENT_GESTURE_NAMES: Readonly<Record<(typeof PIGMENT_GESTURES)[number], TextKey>> = {
  pigKept: "gesture.pigKept",
  pigBorn: "gesture.pigBorn",
  pigChanged: "gesture.pigChanged",
  pigMadder: "gesture.pigMadder",
  pigOchre: "gesture.pigOchre",
  pigSapGreen: "gesture.pigSapGreen",
  pigVerdigris: "gesture.pigVerdigris",
  pigCobalt: "gesture.pigCobalt",
  pigViolet: "gesture.pigViolet",
};

const PIGMENT_GESTURE: Readonly<Record<PigmentId, Gesture>> = {
  madder: "pigMadder",
  ochre: "pigOchre",
  sapGreen: "pigSapGreen",
  verdigris: "pigVerdigris",
  cobalt: "pigCobalt",
  violet: "pigViolet",
};

/** Où le pigment est pris : à la naissance (avec celui qui était proposé), ou plus tard. */
export type PigmentMoment =
  | { readonly birth: true; readonly suggested: PigmentId }
  | { readonly birth: false; readonly current: PigmentId | null };

/**
 * Ce qu'on compte quand un pigment est pris : à la naissance, le pigment proposé gardé ou un
 * autre choisi ; après, un changement ; et toujours, le pigment pris. Retoucher, après la
 * naissance, le pigment que la cellule porte déjà n'est pas un changement : rien n'est compté.
 */
export function pigmentGestures(chosen: PigmentId, at: PigmentMoment): readonly Gesture[] {
  if (!at.birth && at.current === chosen) return [];
  const how: Gesture = !at.birth ? "pigChanged" : chosen === at.suggested ? "pigKept" : "pigBorn";
  return [how, PIGMENT_GESTURE[chosen]];
}

/**
 * Prendre un pigment : l'ordre part, et les gestes sont comptés. À la naissance, l'ordre part
 * toujours (la cellule naît de ce pigment) ; après, seulement si le pigment change.
 */
export function takePigment(
  send: (order: Order) => unknown,
  pigment: PigmentId,
  at: PigmentMoment,
): void {
  const gestures = pigmentGestures(pigment, at);
  if (gestures.length === 0) return;
  send({ type: "choosePigment", pigment });
  for (const gesture of gestures) noteGesture(gesture);
}
