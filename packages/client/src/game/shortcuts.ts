/**
 * Les raccourcis clavier sur ordinateur (QV-03, ADR 0082) : les touches 1 à 6 ouvrent les
 * onglets, Entrée touche le bouton principal de la fiche ouverte. Jamais pendant qu'on écrit,
 * jamais avec Ctrl, Alt ou Cmd (ce sont les raccourcis du navigateur). Seules les fiches qui
 * marquent leur bouton principal (`data-enter`) répondent à Entrée.
 */
import type { ComfortGesture } from "@o27/data";

export type Shortcut =
  { readonly kind: "tab"; readonly index: number } | { readonly kind: "enter" };

export interface KeyFacts {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  /** La balise de l'élément qui a le focus (« BUTTON », « INPUT »…), en capitales. */
  readonly tag: string;
  /** L'élément se modifie au clavier (contentEditable). */
  readonly editable: boolean;
  /** Une fiche est ouverte par-dessus la page : elle garde la main. */
  readonly dialogOpen: boolean;
  /**
   * L'élément est dans la fiche ouverte. Un bouton resté en focus derrière elle (celui qui l'a
   * ouverte) ne garde pas la touche Entrée : c'est la fiche qui la prend.
   */
  readonly inDialog: boolean;
}

/** Ces éléments ont déjà leur sens pour la touche : on les laisse faire. */
const TYPING = new Set(["INPUT", "TEXTAREA", "SELECT"]);
/** Dans la fiche, ces éléments ont déjà leur sens pour Entrée. */
const PRESSABLE = new Set(["BUTTON", "A", "SUMMARY"]);

/** Ce qu'il faut d'une touche pour savoir si elle est au jeu : ni raccourci du navigateur, ni frappe. */
export type KeyPress = Pick<KeyFacts, "ctrlKey" | "metaKey" | "altKey" | "tag" | "editable">;

/**
 * La touche est-elle au jeu ? Non avec Ctrl, Alt ou Cmd (les raccourcis du navigateur), ni dans
 * un champ où l'on écrit. Lu par les raccourcis et par le zoom de la coupe au clavier.
 */
export function keyForGame(press: KeyPress): boolean {
  if (press.ctrlKey || press.metaKey || press.altKey) return false;
  return !press.editable && !TYPING.has(press.tag);
}

export function shortcutOf(facts: KeyFacts): Shortcut | null {
  if (!keyForGame(facts)) return null;
  // Une fiche ouverte : on ne change pas d'onglet derrière elle.
  if (/^[1-6]$/.test(facts.key)) {
    return facts.dialogOpen ? null : { kind: "tab", index: Number(facts.key) - 1 };
  }
  if (facts.key !== "Enter" || !facts.dialogOpen) return null;
  return facts.inDialog && PRESSABLE.has(facts.tag) ? null : { kind: "enter" };
}

/** Le premier bouton principal qui peut être touché : un bouton éteint ne compte pas. */
export function firstEnabled<T extends { readonly disabled: boolean }>(
  buttons: readonly T[],
): T | null {
  return buttons.find((button) => !button.disabled) ?? null;
}

/** Le geste compté pour un raccourci suivi d'effet (C-17). */
export function shortcutGesture(shortcut: Shortcut): ComfortGesture {
  return shortcut.kind === "tab" ? "keyTab" : "keyGo";
}
