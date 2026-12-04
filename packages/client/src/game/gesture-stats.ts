/**
 * Les gestes faits à l'écran (règle C-17), sur l'écran du gardien : combien de fois chaque
 * onglet et chaque rubrique ont été ouverts sur 30 jours (ADR 0062), puis les autres gestes.
 * Que des totaux, sans joueur.
 */
import { fr } from "@o27/data";
import type { TextKey } from "@o27/data";
import { num, rows, text } from "./read";

export interface GestureTotal {
  readonly gesture: string;
  readonly count: number;
  /** Le nom à montrer : celui de l'onglet ou de la rubrique ; `null` pour un autre geste. */
  readonly label: TextKey | null;
}

export interface GestureStats {
  readonly tabs: readonly GestureTotal[];
  readonly rubrics: readonly GestureTotal[];
  readonly others: readonly GestureTotal[];
}

/** « tabEvolve » → « tab.evolve », « rubDefense » → « rub.defense », si ce texte existe. */
export function gestureLabel(gesture: string): TextKey | null {
  const found = /^(tab|rub)([A-Z][a-zA-Z]*)$/.exec(gesture);
  if (found === null) return null;
  const [, kind = "", name = ""] = found;
  const key = `${kind}.${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  return Object.hasOwn(fr, key) ? (key as TextKey) : null;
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
  const all = [...counts]
    .map(([gesture, count]) => ({ gesture, count, label: gestureLabel(gesture) }))
    .sort((a, b) => b.count - a.count || a.gesture.localeCompare(b.gesture));
  const kind = (prefix: string) =>
    all.filter((total) => total.label !== null && total.gesture.startsWith(prefix));
  return {
    tabs: kind("tab"),
    rubrics: kind("rub"),
    others: all.filter((total) => total.label === null),
  };
}

/** La part d'un total dans sa liste, en pour cent arrondi. */
export function gestureShare(total: GestureTotal, list: readonly GestureTotal[]): number {
  const sum = list.reduce((all, item) => all + item.count, 0);
  return sum > 0 ? Math.round((total.count * 100) / sum) : 0;
}
