// Le focus d'un dialogue, sans navigateur : qui le reçoit à l'ouverture, où va Tab (règle F-12).

/** Ce qui peut recevoir le focus au clavier dans un dialogue. */
export const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]",
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(", ");

/** À l'ouverture : l'élément désigné, sinon le premier focalisable, sinon le dialogue lui-même. */
export function firstFocus<T>(designated: T | null, focusables: readonly T[], dialog: T): T {
  return designated ?? focusables[0] ?? dialog;
}

/**
 * Où mettre le focus quand on appuie sur Tab (ou Maj+Tab avec `backwards`) depuis l'élément
 * n° `index` sur `count` (-1 : le dialogue lui-même). Rend le numéro de l'élément, -1 pour le
 * dialogue, ou `null` quand le navigateur peut avancer seul sans sortir du dialogue.
 */
export function tabTarget(index: number, count: number, backwards: boolean): number | null {
  if (count === 0) return -1;
  const last = count - 1;
  if (backwards) return index <= 0 ? last : null;
  return index === -1 || index === last ? 0 : null;
}

/** Ce que fait une touche : fermer (si le dialogue se ferme), faire tourner Tab, ou rien. */
export function dialogKey(key: string, closable: boolean): "close" | "tab" | null {
  if (key === "Tab") return "tab";
  return key === "Escape" && closable ? "close" : null;
}
