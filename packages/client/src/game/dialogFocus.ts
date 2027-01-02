// Le focus d'un dialogue (règle F-12) : qui le reçoit à l'ouverture, où va Tab, ce qui le ferme ; essayé
// sans navigateur, avec des éléments factices.
import { holdBack } from "./backKey";

/** Ce qui peut recevoir le focus au clavier dans un dialogue. */
export const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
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

/** Les éléments focalisables des anneaux d'un dialogue, dans l'ordre : la région libre, puis lui. */
export function focusablesIn(rings: readonly HTMLElement[]): HTMLElement[] {
  return rings
    .flatMap((ring) => Array.from(ring.querySelectorAll<HTMLElement>(FOCUSABLE)))
    .filter(
      (element) =>
        element.closest("[hidden]") === null && getComputedStyle(element).visibility === "visible",
    );
}

const GUIDE_ACTS = ".guide-acts";
const PRECEDING = 2;
const FOLLOWING = 4;

function browserMovesOn(panel: HTMLElement, from: Element | null, backwards: boolean): boolean {
  if (from === null || from === panel || !panel.contains(from)) return false;
  const side = backwards ? PRECEDING : FOLLOWING;
  return focusablesIn([panel]).some(
    (element) => (from.compareDocumentPosition(element) & side) !== 0,
  );
}

export function keepFocus(
  panel: HTMLElement,
  page: Pick<Document, "activeElement" | "body">,
): void {
  const { activeElement, body } = page;
  const off = panel.contains(activeElement) && activeElement?.matches(":disabled") === true;
  if (off || activeElement === null || activeElement === body) panel.focus({ preventScroll: true });
}

export function watchFocus(
  panel: HTMLElement,
  page: Pick<Document, "activeElement" | "body">,
): () => void {
  const watch = new MutationObserver(() => {
    keepFocus(panel, page);
  });
  watch.observe(panel, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled"],
  });
  return () => {
    watch.disconnect();
  };
}

/** Ce qu'un dialogue ouvert tient : ses éléments, ce qui le ferme, la page où il écoute. */
export interface DialogHold {
  /** Le dialogue. */
  readonly panel: HTMLElement;
  /** Non modal : la région de la page qu'il laisse libre (la lame), ou `null`. */
  readonly around: HTMLElement | null;
  readonly modal: boolean;
  readonly isFront?: boolean;
  /** L'élément qui reçoit le focus à l'ouverture, ou `null`. */
  readonly designated: HTMLElement | null;
  /** Ce qui le ferme, lu à chaque geste ; `undefined` : le joueur doit choisir. */
  readonly closer: () => (() => void) | undefined;
  /** À qui rendre le focus à la fermeture ; `null` : à l'élément qui l'avait à l'ouverture. */
  readonly returnTo: () => HTMLElement | null;
  readonly page: Pick<
    Document,
    "activeElement" | "addEventListener" | "removeEventListener" | "querySelector"
  >;
}

const opened: DialogHold[] = [];

/**
 * Ouvre un dialogue (règle F-12) : le focus posé, Tab qui tourne dans ses anneaux (la région qu'il
 * laisse libre, puis lui), Échap qui le ferme depuis l'un ou l'autre. Non modal, un toucher hors
 * de ses anneaux le ferme d'abord : rien ne s'ouvre par-dessus lui (G-18). Rend de quoi le
 * refermer : les écouteurs retirés, le focus rendu.
 */
export function holdDialog(hold: DialogHold): () => void {
  const { panel, page } = hold;
  const previous = page.activeElement;
  const rings = hold.around === null ? [panel] : [hold.around, panel];
  firstFocus<HTMLElement>(hold.designated, focusablesIn([panel]), panel).focus();
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Enter" && event.repeat && event.target instanceof HTMLButtonElement) {
      event.preventDefault();
      return;
    }
    const onClose = hold.closer();
    const action = dialogKey(event.key, onClose !== undefined);
    if (action === null) return;
    // Un dialogue ouvert dans un autre : seul le plus proche de la touche répond.
    event.stopPropagation();
    if (action === "close") {
      onClose?.();
      return;
    }
    const from = page.activeElement;
    const guide = page.querySelector<HTMLElement>(GUIDE_ACTS);
    const stops = focusablesIn(guide === null ? rings : [...rings, guide]);
    const index = stops.findIndex((element) => element === from);
    if (index === -1 && browserMovesOn(panel, from, event.shiftKey)) return;
    const beside = stops[index + (event.shiftKey ? -1 : 1)] ?? panel;
    const target = tabTarget(index, stops.length, event.shiftKey);
    if (target === null && guide?.contains(beside) === guide?.contains(from)) return;
    event.preventDefault();
    (target === null ? beside : (stops[target] ?? panel)).focus();
  };
  const onGuideKey = (event: KeyboardEvent): void => {
    if (page.querySelector(GUIDE_ACTS)?.contains(event.target as Node) !== true) return;
    if (opened.at(-1) === hold) onKeyDown(event);
  };
  const away = (event: Event): void => {
    const target = event.target instanceof Node ? event.target : null;
    if (rings.some((ring) => ring.contains(target))) return;
    hold.closer()?.();
  };
  opened.push(hold);
  page.addEventListener("keydown", onGuideKey);
  for (const ring of rings) ring.addEventListener("keydown", onKeyDown);
  if (!hold.modal) page.addEventListener("pointerdown", away, true);
  const releaseBack = holdBack({
    leave: hold.closer,
    steps: () => 1,
    isPage: false,
    isFront: hold.isFront === true,
  });
  return () => {
    releaseBack();
    opened.splice(opened.indexOf(hold), 1);
    page.removeEventListener("keydown", onGuideKey);
    for (const ring of rings) ring.removeEventListener("keydown", onKeyDown);
    if (!hold.modal) page.removeEventListener("pointerdown", away, true);
    const target = hold.returnTo();
    const back = target ?? previous;
    if (back instanceof HTMLElement && back.isConnected) {
      back.focus({ preventScroll: target !== null });
    }
  };
}

let sheets = 0;
const told = new Set<() => void>();

export function onSheets(listener: () => void): () => void {
  told.add(listener);
  return () => {
    told.delete(listener);
  };
}

export const sheetOpen = (): boolean => sheets > 0;

export function openSheet(): () => void {
  const change = (by: number): void => {
    sheets += by;
    for (const tell of told) tell();
  };
  change(1);
  return () => {
    change(-1);
  };
}
