/**
 * Le Centrosome sans texte (ADR 0131) : l'ordre des lignes, les lots de la barre du bas, le
 * toucher d'une cellule fermée, et ce dont parle l'aide « ? ». Aucune règle ici : ce qui est
 * ouvert vient de la table de déblocage (`unlock.ts`) et du moteur (`closedRanks`,
 * `maxTrainable`) ; le niveau d'une cellule fille, de sa silhouette (ADR 0107).
 */
import { closedRanks, maxTrainable } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TRAIN_COUNT_MAX } from "@o27/data";
import type { Gesture, Order, TroopId } from "@o27/data";
import { sendBirths } from "./centrosome";
import { troopLook } from "./glyphsTroops";
import { noteGesture } from "./gestures";
import type { LegendEntry } from "./facts";
import { sheetLegend, sheetShownFor } from "./sheetLegend";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** Les cellules filles du niveau 1 au niveau 5 ; à niveau égal, dans l'ordre reçu. */
export function byLevel(ids: readonly TroopId[]): TroopId[] {
  return [...ids].sort((one, other) => troopLook(one).rank - troopLook(other).rank);
}

/** Les lots qu'on choisit en bas : une, dix, cent, ou le plus possible. */
export const LOTS = [1, 10, 100, "max"] as const;
export type Lot = (typeof LOTS)[number];

/** Le geste compté pour chaque lot lancé ; « +1 » a déjà les siens (`birthQueued`). */
const LOT_GESTURES: Readonly<Record<Lot, Gesture | null>> = {
  1: null,
  10: "birthLotTen",
  100: "birthLotHundred",
  max: "birthLotMax",
};

/**
 * Combien un lot fait naître. « Max » : ce que permet le moteur (`maxTrainable`), et au moins
 * une, pour que le bouton dise toujours ce qui manque plutôt que de rester muet ; jamais plus
 * qu'un ordre n'en accepte.
 */
export function lotCount(state: PlayerState, troop: TroopId, lot: Lot): number {
  return lot === "max" ? Math.min(TRAIN_COUNT_MAX, Math.max(1, maxTrainable(state, troop))) : lot;
}

/** Lance un lot : l'ordre part, et le lot choisi est compté (règle C-17). */
export function sendLot(
  state: PlayerState,
  troop: TroopId,
  lot: Lot,
  onOrder: (order: Order) => void,
): void {
  const gesture = LOT_GESTURES[lot];
  if (gesture !== null) noteGesture(gesture);
  sendBirths(state, troop, lotCount(state, troop, lot), onOrder);
}

/** Une cellule fermée touchée : compté (le son `refuse` vient du bouton éteint, G-22). */
export function touchClosed(): void {
  noteGesture("lockedTroops");
}

/** Une ligne de l'aide « ? », dans l'ordre où elle se lit. */
export type HelpItem =
  "head" | "upkeep" | "owned" | "attack" | "defense" | "birth" | "cost" | "pick" | "closed";

/** La défense des cellules filles ne se montre qu'avec les rivaux qui attaquent (F-03). */
export function showsDefense(state: PlayerState): boolean {
  return isVisible("defense", state.tier);
}

/** Ce dont parle l'aide : seulement ce que l'écran montre (F-03). */
export function helpItems(state: PlayerState): HelpItem[] {
  const items: HelpItem[] = ["head", "upkeep", "owned", "attack"];
  if (showsDefense(state)) items.push("defense");
  items.push("birth", "cost", "pick");
  if (closedRanks(state).length > 0) items.push("closed");
  return items;
}

/**
 * Le reste de l'aide, l'unique « ? » du Centrosome bâti (G-60) : les icônes de sa partie organite
 * (son niveau, son chantier, sa file, son prix de montée). L'ATP en est retiré : l'aide de l'armée
 * le nomme déjà, au prix d'une cellule fille.
 */
export function centrosomeSheetLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  return sheetLegend(state, "nursery", lang, sheetShownFor(state, "nursery")).filter(
    (entry) => entry.id !== "sugar",
  );
}
