/**
 * Les gestes faits à l'écran (règle C-17), sur l'écran du gardien : combien de fois chaque
 * onglet et chaque rubrique ont été ouverts sur 30 jours (ADR 0062), puis les autres gestes.
 * Que des totaux, sans joueur.
 */
import type { Gesture, TextKey } from "@o27/data";
import { num, rows, text } from "./read";
import { gestureName } from "./tabs";

export interface GestureTotal {
  readonly gesture: string;
  readonly count: number;
  /** Le nom à montrer, en français ou en anglais. */
  readonly label: TextKey;
}

/** Les gestes comptés qui ne sont ni un onglet ni une rubrique. */
type OtherGesture = Exclude<Gesture, `tab${string}` | `rub${string}`>;

/** Leur nom : un geste ajouté à la liste sans nom est refusé par le compilateur. */
const OTHER_NAMES: Readonly<Record<OtherGesture, TextKey>> = {
  goTo: "gesture.goTo",
  stockOpen: "gesture.stockOpen",
  stockNewSeen: "gesture.stockNewSeen",
  tooOldSeen: "gesture.tooOldSeen",
  foeAtSeen: "gesture.foeAtSeen",
  foeAtMap: "gesture.foeAtMap",
  spotBack: "gesture.spotBack",
};

function isOther(gesture: string): gesture is OtherGesture {
  return Object.hasOwn(OTHER_NAMES, gesture);
}

/** Le nom d'un geste compté ; `null` pour un nom que le jeu ne connaît pas. */
export function gestureLabel(gesture: string): TextKey | null {
  return gestureName(gesture) ?? (isOther(gesture) ? OTHER_NAMES[gesture] : null);
}

export interface GestureStats {
  readonly tabs: readonly GestureTotal[];
  readonly rubrics: readonly GestureTotal[];
  readonly others: readonly GestureTotal[];
}

/** Relit les gestes envoyés par le serveur (jour, palier, geste, nombre) ; `null` s'ils manquent. */
export function readGestures(value: unknown): GestureStats | null {
  if (!Array.isArray(value)) return null;
  const counts = new Map<string, number>();
  for (const row of rows(value)) {
    const gesture = text(row.geste);
    if (gesture === "") continue;
    counts.set(gesture, (counts.get(gesture) ?? 0) + num(row.nombre));
  }
  // Un nom inconnu (venu d'une version plus récente, ou abîmé) n'est pas montré.
  const all = [...counts]
    .flatMap(([gesture, count]) => {
      const label = gestureLabel(gesture);
      return label === null ? [] : [{ gesture, count, label }];
    })
    .sort((a, b) => b.count - a.count || a.gesture.localeCompare(b.gesture));
  const place = (total: GestureTotal) => gestureName(total.gesture) !== null;
  return {
    tabs: all.filter((total) => place(total) && total.gesture.startsWith("tab")),
    rubrics: all.filter((total) => place(total) && total.gesture.startsWith("rub")),
    others: all.filter((total) => !place(total)),
  };
}

/** La part d'un total dans sa liste, en pour cent arrondi. */
export function gestureShare(total: GestureTotal, list: readonly GestureTotal[]): number {
  const sum = list.reduce((all, item) => all + item.count, 0);
  return sum > 0 ? Math.round((total.count * 100) / sum) : 0;
}
