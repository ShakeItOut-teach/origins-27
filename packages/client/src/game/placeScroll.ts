/**
 * Où l'on en était dans chaque page (ADR 0067) : en revenant dans une page par ses onglets ou
 * ses rubriques, elle s'ouvre à l'endroit où on l'avait laissée. La cellule s'ouvre toujours en
 * haut : elle n'est jamais cachée. Ce qui emmène ailleurs (« Me montrer », un bandeau d'alerte,
 * « Voir sur la carte ») ouvre en haut, pour que la chose montrée soit sous les yeux ; retoucher
 * l'onglet déjà ouvert remonte en haut. Le souvenir dure le temps de la visite ; recharger le
 * jeu repart du haut. Chaque page rouverte plus bas que le haut est comptée (geste `spotBack`).
 */
import { useLayoutEffect, useRef } from "react";
import { noteGesture } from "./gestures";
import type { Place } from "./tabs";

/** La hauteur lue dans chaque page, par page. */
export type Spots = ReadonlyMap<string, number>;

/** Le nom d'une page : son onglet et sa rubrique. */
export function placeKey(place: Place): string {
  return `${place.tab}/${place.rubric ?? ""}`;
}

function isCell(key: string): boolean {
  // La lame seule (ADR 0134) : ses rubriques d'évolution, elles, gardent leur hauteur.
  return key === "cell/" || key === "cell/slide";
}

/** Ce qu'on garde en quittant une page : la hauteur où l'on lisait, sauf pour la cellule. */
export function leavePlace(spots: Spots, from: string, y: number): Spots {
  if (isCell(from)) return spots;
  const next = new Map(spots);
  next.set(from, Math.max(0, Math.round(y)));
  return next;
}

/** La hauteur où rouvrir une page : celle qu'on y avait laissée, le haut sinon. */
export function spotAt(spots: Spots, key: string): number {
  return isCell(key) ? 0 : (spots.get(key) ?? 0);
}

/** Ce que le joueur touche : un onglet ou une rubrique, celui déjà ouvert, ou autre chose. */
export type Touch = "tab" | "current" | "other";

interface Touchable {
  closest(selector: string): { getAttribute(name: string): string | null } | null;
}

function isTouchable(target: unknown): target is Touchable {
  return (
    typeof target === "object" &&
    target !== null &&
    "closest" in target &&
    typeof target.closest === "function"
  );
}

/**
 * La marque des boutons de la barre des onglets et de la barre des rubriques. Les filtres d'une
 * page (Rapports, Classement) sont aussi des `role="tab"`, mais ne changent pas de page.
 */
export const PAGE_TAB = "[data-page-tab]";

/** Un onglet ou une rubrique porte la marque ; celui ouvert porte `aria-selected`. */
export function touchOf(target: unknown): Touch {
  if (!isTouchable(target)) return "other";
  const tab = target.closest(PAGE_TAB);
  if (tab === null) return "other";
  return tab.getAttribute("aria-selected") === "true" ? "current" : "tab";
}

/** Ce que la mémoire lit et fait défiler : la fenêtre du navigateur, ou une fausse en test. */
export interface ScrollPage {
  readonly scrollY: number;
  scrollTo(x: number, y: number): void;
  addEventListener(
    type: string,
    listener: (event: { readonly target: unknown }) => void,
    options: AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: (event: { readonly target: unknown }) => void,
    options: EventListenerOptions,
  ): void;
}

export interface ScrollMemory {
  /** Une page s'ouvre : à sa hauteur si l'on y revient par ses onglets, en haut sinon. */
  open(key: string): void;
  /** La page a grandi : une hauteur qu'elle était trop courte pour atteindre est redemandée. */
  grew(): void;
  /** Retire tous les écouteurs. */
  stop(): void;
}

const READ = ["scroll"] as const;
const TOUCH = ["pointerdown", "keydown"] as const;
const WHEEL = ["wheel"] as const;

/**
 * La mémoire des hauteurs. La hauteur est lue au fil du défilement, et au moment où l'on touche
 * l'écran ou une touche : quand la page change, la nouvelle est déjà posée et le navigateur ne
 * dit plus où l'on était dans l'ancienne. Une hauteur que la page, encore courte, ne peut pas
 * atteindre reste demandée jusqu'à ce qu'elle grandisse, ou que le joueur reprenne la main : il
 * touche la page, appuie sur une touche, ou fait défiler à la molette ou au pavé.
 *
 * Le clic sur un onglet est écouté deux fois : avant le jeu (retoucher l'onglet ouvert remonte en
 * haut), puis après (la page a changé ; si elle n'a pas changé, l'arrivée par un onglet est
 * oubliée, pour qu'un changement de page venu d'ailleurs ouvre en haut).
 */
export function scrollMemory(page: ScrollPage, note: () => void): ScrollMemory {
  let spots: Spots = new Map();
  let shown: string | null = null;
  let lastY = 0;
  let viaTabs = false;
  let pending: number | null = null;

  const reach = (y: number): void => {
    page.scrollTo(0, y);
    if (page.scrollY + 1 < y) {
      pending = y;
      return;
    }
    pending = null;
    lastY = y;
    if (y > 0) note();
  };
  const read = (): void => {
    if (pending === null) lastY = page.scrollY;
  };
  const touch = (event: { readonly target: unknown }): void => {
    const kind = touchOf(event.target);
    viaTabs = kind === "tab";
    // Toucher la page reprend la main ; toucher un onglet garde la hauteur encore demandée.
    if (pending !== null && kind === "other") pending = null;
    lastY = pending ?? page.scrollY;
  };
  const click = (event: { readonly target: unknown }): void => {
    if (touchOf(event.target) !== "current") return;
    pending = null;
    page.scrollTo(0, 0);
    lastY = 0;
  };
  const letGo = (): void => {
    pending = null;
  };
  const settle = (): void => {
    viaTabs = false;
  };
  const options = { passive: true, capture: true };
  for (const type of READ) page.addEventListener(type, read, options);
  for (const type of TOUCH) page.addEventListener(type, touch, options);
  for (const type of WHEEL) page.addEventListener(type, letGo, options);
  page.addEventListener("click", click, options);
  page.addEventListener("click", settle, { passive: true, capture: false });

  return {
    open(key) {
      if (shown !== null) spots = leavePlace(spots, shown, lastY);
      const back = viaTabs;
      viaTabs = false;
      shown = key;
      reach(back ? spotAt(spots, key) : 0);
    },
    grew() {
      if (pending !== null) reach(pending);
    },
    stop() {
      for (const type of READ) page.removeEventListener(type, read, { capture: true });
      for (const type of TOUCH) page.removeEventListener(type, touch, { capture: true });
      for (const type of WHEEL) page.removeEventListener(type, letGo, { capture: true });
      page.removeEventListener("click", click, { capture: true });
      page.removeEventListener("click", settle, { capture: false });
    },
  };
}

/** Branche la mémoire sur la fenêtre : la page ouverte, et la page qui grandit. */
export function useRememberedScroll(here: Place): void {
  const memory = useRef<ScrollMemory | null>(null);
  const key = placeKey(here);
  useLayoutEffect(() => {
    const made = scrollMemory(window, () => {
      noteGesture("spotBack");
    });
    memory.current = made;
    const watch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            made.grew();
          });
    watch?.observe(document.body);
    return () => {
      watch?.disconnect();
      made.stop();
      memory.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    memory.current?.open(key);
  }, [key]);
}
