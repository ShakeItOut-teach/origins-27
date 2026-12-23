/**
 * Le menu de la carte (ADR 0143) : ouvert d'un appui long sur votre cellule, du clic droit ou de
 * la touche Menu. Il montre la carte en tableau (ou rend la coupe) et, l'océan ouvert, mène au
 * déménagement vers les eaux riches de la semaine, s'il y en a dans votre zone.
 */
import { richWaterSpots } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Gesture, TextKey } from "@o27/data";
import type { CutView } from "./cutMemory";
import { isOrderOpen } from "./unlock";

import { MENU_ICONS } from "./cutIcons";
import type { CutMenuEntry } from "./cutIcons";

export type { CutMenuEntry } from "./cutIcons";

export const CUT_MENU_LABELS: Readonly<Record<CutMenuEntry, TextKey>> = {
  table: "cut.toTable",
  cut: "cut.toCut",
  move: "cut.move",
};

/** L'icône de chaque entrée : le menu se lit en icônes, les mots sont dits à voix haute (ADR 0143). */
export const CUT_MENU_ICONS = MENU_ICONS;

/** Ce que compte chaque entrée choisie (C-17). */
export const CUT_MENU_GESTURES: Readonly<Record<CutMenuEntry, Gesture>> = {
  table: "cutMenuTable",
  cut: "cutMenuCut",
  move: "cutMenuMove",
};

export const CUT_MENU_FOCUS: Readonly<Record<Exclude<CutMenuEntry, "move">, string>> = {
  table: '[data-testid="cut-table-back"]',
  cut: '[data-testid="map-home"]',
};

const STAYING = ["cut-marches", "cut-you", "cut-table-back"];

export function marchesFocus(page: Pick<Document, "querySelector">): HTMLElement | null {
  for (const id of STAYING) {
    const button = page.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (button !== null) return button;
  }
  return null;
}

/** Les entrées du menu, dans l'ordre : la vue, puis le déménagement s'il est ouvert. */
export function cutMenuEntries(state: PlayerState, view: CutView): CutMenuEntry[] {
  const entries: CutMenuEntry[] = [view === "cut" ? "table" : "cut"];
  if (isOrderOpen("moveCell", state.tier) && richWaterSpots(state).length > 0) {
    entries.push("move");
  }
  return entries;
}
