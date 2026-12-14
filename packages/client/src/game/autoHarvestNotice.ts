/**
 * La fenêtre qui s'ouvre quand on active la récolte automatique (demande du propriétaire du
 * 14/12/2026, ADR 0101) : l'appareil retient que le joueur a coché « J'ai compris », et elle ne
 * s'ouvre plus jamais sur cet appareil. Un stockage absent, bloqué, plein ou abîmé ne casse
 * rien : la fenêtre s'ouvre de nouveau, ou on oublie simplement d'écrire.
 */

type Shelf = Pick<Storage, "getItem" | "setItem">;

export const AUTO_HARVEST_UNDERSTOOD_KEY = "o27.recolte-auto.comprise";

/** Vrai si le joueur a déjà coché « J'ai compris » sur cet appareil. */
export function readUnderstood(storage: Shelf | null): boolean {
  if (storage === null) return false;
  try {
    return storage.getItem(AUTO_HARVEST_UNDERSTOOD_KEY) === "1";
  } catch {
    return false;
  }
}

/** Retient « J'ai compris » ; `false` si l'appareil refuse d'écrire. */
export function saveUnderstood(storage: Shelf | null): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(AUTO_HARVEST_UNDERSTOOD_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

/**
 * La fenêtre s'ouvre seulement quand le joueur active la récolte (pas quand il l'arrête), si
 * l'ordre est accepté et tant qu'il n'a pas coché « J'ai compris ».
 */
export function showsNotice(toggle: {
  readonly on: boolean;
  readonly accepted: boolean;
  readonly understood: boolean;
}): boolean {
  return toggle.on && toggle.accepted && !toggle.understood;
}

/** Le stockage de l'appareil, ou `null` s'il n'y en a pas (rendu hors navigateur, accès refusé). */
export function deviceShelf(): Shelf | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
