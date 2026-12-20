/**
 * Le nom de chaque pas mesuré de l’arrivée (règle C-17, ADR 0147), sur l’écran du gardien : la clé
 * de texte du geste. Une clé qui manque aux textes est refusée par le compilateur.
 */
import { ARRIVAL_GESTURES } from "@o27/data";
import type { TextKey } from "@o27/data";

type ArrivalGesture = (typeof ARRIVAL_GESTURES)[number];

const nameOf = (gesture: ArrivalGesture): TextKey => `gesture.${gesture}`;

export const ARRIVAL_GESTURE_NAMES = Object.fromEntries(
  ARRIVAL_GESTURES.map((gesture) => [gesture, nameOf(gesture)]),
) as Readonly<Record<ArrivalGesture, TextKey>>;
