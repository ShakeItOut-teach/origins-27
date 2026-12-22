/**
 * Le menu du noyau (ADR 0150) : un appui long sur le noyau, au cœur de la cellule, ouvre un petit
 * menu. De haut en bas : voir en tableau (ou revenir à la lame), changer les couleurs des
 * organites, changer le fond de la lame, remettre en place. Chaque entrée garde le palier de ce
 * qu'elle remplace (règle F-03) : la vue en tableau celui de l'ancienne bascule, les trois autres
 * celui de l'ancien bouton Arranger.
 */
import type { Gesture } from "@o27/data";
import { createContext, useState } from "react";
import { bubbleCenter } from "./glyphName";
import { ARRANGE_OPENS_WITH, TABLE_OPENS_WITH } from "./slideLook";
import type { CellView, SlideLook } from "./slideLook";
import { isVisible } from "./unlock";

export type MenuEntry = "table" | "slide" | "colors" | "stain" | "reset";

/** Les réglages qui s'ouvrent depuis le menu, dans une fiche par-dessus le bas de l'écran (ADR 0152, décision 16). */
export type SlidePanel = "colors" | "stain";

/** Les entrées du menu à ce palier, de haut en bas ; aucune : pas de menu. */
export function menuEntries(tier: number, view: CellView): MenuEntry[] {
  const entries: MenuEntry[] = [];
  if (isVisible(TABLE_OPENS_WITH, tier)) entries.push(view === "table" ? "slide" : "table");
  if (isVisible(ARRANGE_OPENS_WITH, tier)) entries.push("colors", "stain", "reset");
  return entries;
}

/**
 * Le geste compté pour chaque entrée choisie (règle C-17). La vue en tableau garde le nom
 * d'avant, `cellTable`, pour que ses totaux se suivent.
 */
export const MENU_GESTURES: Readonly<Record<MenuEntry, Gesture>> = {
  table: "cellTable",
  slide: "menuSlide",
  colors: "menuColors",
  stain: "menuStain",
  reset: "menuReset",
};

/** Ce que fait une entrée choisie : la vue, l'aspect à garder (`null` : inchangé), le panneau. */
export interface MenuChoice {
  readonly gesture: Gesture;
  readonly view: CellView;
  readonly look: SlideLook | null;
  readonly panel: SlidePanel | null;
}

/**
 * Une entrée choisie : « tableau » passe en tableau, toute autre revient à la lame ; « remettre en
 * place » vide la disposition mais garde les couleurs et le fond ; « couleurs » et « fond » ouvrent
 * leur fiche par-dessus le bas de l'écran (ADR 0152, décision 16).
 */
export function menuChoice(entry: MenuEntry, look: SlideLook): MenuChoice {
  return {
    gesture: MENU_GESTURES[entry],
    view: entry === "table" ? "table" : "world",
    look: entry === "reset" ? { ...look, layout: {} } : null,
    panel: entry === "colors" || entry === "stain" ? entry : null,
  };
}

/**
 * Le réglage qui reste ouvert : seulement sur la lame montrée. Ailleurs (un autre onglet, le
 * tableau), il se ferme pour de bon : il ne revient pas seul au retour sur la lame (G-18).
 */
export function keptPanel(panel: SlidePanel | null, slideShown: boolean): SlidePanel | null {
  return slideShown ? panel : null;
}

/** Le réglage ouvert de la lame, et de quoi le changer ; fermé pour de bon hors de la lame. */
export function useSlidePanel(
  slideShown: boolean,
): readonly [SlidePanel | null, (panel: SlidePanel | null) => void] {
  const [panel, setPanel] = useState<SlidePanel | null>(null);
  const kept = keptPanel(panel, slideShown);
  if (kept !== panel) setPanel(kept);
  return [kept, setPanel];
}

/**
 * Ouvre le menu depuis le bouton qui l'a demandé (le noyau de la lame, ou sa case du tableau) ;
 * `null` quand le menu n'existe pas (avant son palier, ou la Cellule fermée).
 */
export type OpenMenu = (trigger: HTMLElement) => void;
export const NucleusMenuContext = createContext<OpenMenu | null>(null);
/** Le menu est-il ouvert ? Ses boutons le disent à voix haute (`aria-expanded`, règle F-11). */
export const NucleusMenuShown = createContext(false);

/** Ce qu'un bouton qui ouvre le menu dit à voix haute : qu'il ouvre un menu, s'il est ouvert, sa touche. */
export interface MenuTrigger {
  readonly "aria-haspopup"?: "menu";
  readonly "aria-expanded"?: boolean;
  readonly "aria-keyshortcuts"?: string;
}

/**
 * Un bouton qui ouvre le menu d'un appui long, du clic droit ou de la touche Menu (Maj + F10) le
 * dit au lecteur d'écran (règle F-11) ; avant le palier du menu, il ne dit rien.
 */
export function menuTrigger(open: OpenMenu | null, shown: boolean): MenuTrigger {
  if (open === null) return {};
  return { "aria-haspopup": "menu", "aria-expanded": shown, "aria-keyshortcuts": "Shift+F10" };
}

interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** L'écart entre le noyau et son menu, et avec le bord de l'écran. */
const GAP = 8;

/**
 * Où poser le menu : sous le bouton qui l'a ouvert, centré sur lui, sans sortir de l'écran ; au-
 * dessus s'il n'y a pas la place dessous ; contre le haut s'il n'y a de place nulle part.
 */
export function menuSpot(
  anchor: Rect,
  size: { readonly width: number; readonly height: number },
  screen: { readonly width: number; readonly height: number },
): { readonly left: number; readonly top: number } {
  const center = bubbleCenter(anchor.left + anchor.width / 2, size.width, screen.width);
  const below = anchor.top + anchor.height + GAP;
  const above = anchor.top - GAP - size.height;
  let top = below;
  if (below + size.height > screen.height - GAP) top = above >= GAP ? above : GAP;
  return { left: center - size.width / 2, top };
}

/**
 * Une touche dans le menu : l'entrée où va le focus, `"close"` pour le fermer (Échap, Tab), ou
 * `null` pour une touche qui ne le concerne pas. Les flèches tournent en boucle.
 */
export function menuKey(key: string, at: number, count: number): number | "close" | null {
  if (key === "Escape" || key === "Tab") return "close";
  if (count === 0) return null;
  if (key === "ArrowDown") return (at + 1) % count;
  if (key === "ArrowUp") return at <= 0 ? count - 1 : at - 1;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
