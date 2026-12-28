/**
 * Le stockage de l'appareil, lu et écrit sans jamais casser le jeu (règle F-19) : un appareil sans
 * stockage, qui le bloque, le remplit ou y garde une valeur abîmée rend « rien », et l'écriture
 * refusée se dit par un booléen. Chaque module garde sa clé et relit lui-même ce qu'il y trouve.
 */
export type Shelf = Pick<Storage, "getItem" | "setItem">;

export function deviceShelf(): Shelf | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function tabShelf(): Shelf | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readText(shelf: Pick<Shelf, "getItem"> | null, key: string): string | null {
  try {
    return shelf?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Ce qui est gardé sous cette clé, relu en JSON ; `null` s'il n'y a rien, ou rien de lisible. */
export function readJson(shelf: Shelf | null, key: string): unknown {
  try {
    return JSON.parse(shelf?.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Écrit un texte tel quel ; vrai si l'appareil l'a gardé. */
export function writeText(shelf: Shelf | null, key: string, text: string): boolean {
  if (shelf === null) return false;
  try {
    shelf.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

/** Écrit une valeur en JSON ; vrai si l'appareil l'a gardée. */
export function writeJson(shelf: Shelf | null, key: string, value: unknown): boolean {
  return writeText(shelf, key, JSON.stringify(value));
}
