/**
 * Ce que dit le « ? » de la carte (ADR 0143, règle du propriétaire du 20/12/2026 : « des icônes
 * à la place des mots. Un petit point d'interrogation pour que les gens comprennent ce que sont
 * tous ces icônes ») : chaque icône de la coupe, de la fiche et du tableau, et son nom. C'est le
 * seul endroit où ces noms s'écrivent à l'écran ; ailleurs, ils ne sont dits qu'à voix haute.
 */
import type { TextKey, UiElementId } from "@o27/data";
import type { CutSide } from "./cutTargets";
import type { MapLayer } from "./mapFilter";
import { isVisible } from "./unlock";

export type CutIcon =
  | "cells"
  | "rival"
  | "ally"
  | "attack"
  | "defense"
  | "won"
  | "beaten"
  | "maybe"
  | "spy"
  | "fit"
  | "strike"
  | "add"
  | "approach"
  | "clash"
  | "power"
  | "alert"
  | "homeward"
  | "rest"
  | "route"
  | "harvest"
  | "deposit"
  | "march"
  | "cell"
  | "slide"
  | "cycle"
  | "map"
  | "table"
  | "relocate"
  | "goto"
  | "layers"
  | "rise"
  | "day"
  | "rich"
  | "lock"
  | "zoomIn"
  | "zoomOut";

export interface CutIconName {
  readonly icon: CutIcon;
  readonly name: TextKey;
  /** Ce qui doit être débloqué pour que l'icône existe à l'écran (F-03) ; rien : dès la goutte. */
  readonly needs?: UiElementId;
}

/** Les entrées du menu de la carte (`cutMenu.ts`). */
export type CutMenuEntry = "table" | "cut" | "move";

/** L'icône de chaque entrée du menu de la carte : la seule table, reprise par cutMenu. */
export const MENU_ICONS = {
  table: "table",
  cut: "map",
  move: "relocate",
} as const satisfies Readonly<Record<CutMenuEntry, CutIcon>>;

/** Un camp nommé par le « ? » : sa seule forme, qui double sa couleur (G-57), et son nom. */
export interface SideName {
  readonly side: CutSide;
  readonly name: TextKey;
  /** Ce qui doit être débloqué pour que le camp existe à l'écran (F-03) ; rien : dès la goutte. */
  readonly needs?: UiElementId;
}

/**
 * Qui est qui : la forme double la couleur (G-57), sans icône au trait (G-01 ; propriétaire,
 * 21/12/2026, ADR 0152).
 */
export const SIDE_NAMES: readonly SideName[] = [
  { side: "pve", name: "cut.legend.pve" },
  { side: "pvp", name: "cut.legend.pvp", needs: "worldMap" },
  { side: "ally", name: "cut.legend.ally", needs: "alliances" },
];

/** Les icônes du combat, de la marche et des outils. */
export const ICON_NAMES: readonly CutIconName[] = [
  { icon: "attack", name: "cut.icon.attack", needs: "hunt" },
  { icon: "defense", name: "cut.icon.guard", needs: "hunt" },
  { icon: "won", name: "cut.fore.win", needs: "hunt" },
  { icon: "beaten", name: "cut.fore.lose", needs: "hunt" },
  { icon: "maybe", name: "cut.fore.maybe", needs: "rivals" },
  { icon: "spy", name: "cut.fore.spy", needs: "spy" },
  { icon: "cells", name: "cut.fore.empty", needs: "hunt" },
  { icon: "fit", name: "cut.fore.justEnough", needs: "hunt" },
  { icon: "add", name: "cut.fore.add", needs: "hunt" },
  { icon: "strike", name: "cut.icon.bubble", needs: "hunt" },
  { icon: "approach", name: "cut.icon.out" },
  { icon: "clash", name: "story.step.clash", needs: "hunt" },
  { icon: "homeward", name: "cut.icon.back" },
  { icon: "rest", name: "cut.icon.rest" },
  { icon: "route", name: "cut.sort.trip" },
  { icon: "harvest", name: "cut.icon.harvest" },
  { icon: "deposit", name: "map.layer.deposits", needs: "deposits" },
  { icon: "march", name: "map.layer.marches", needs: "worldMap" },
  // Le calque des rivaux, et celui des alliés, qui est aussi le verdict d'un allié au tableau.
  { icon: "rival", name: "map.layer.rivals", needs: "worldMap" },
  { icon: "ally", name: "map.layer.allies", needs: "alliances" },
  { icon: "rise", name: "cut.icon.rise", needs: "worldMap" },
  { icon: "rich", name: "cut.icon.rich", needs: "worldMap" },
  { icon: "lock", name: "cut.icon.lock", needs: "worldMap" },
  { icon: "day", name: "cut.icon.day", needs: "worldMap" },
  { icon: "cell", name: "cut.toYou" },
  { icon: "slide", name: "cut.ascentCell" },
  { icon: "cycle", name: "autoHarvest.name", needs: "autoHarvest" },
  { icon: MENU_ICONS.table, name: "cut.toTable" },
  { icon: MENU_ICONS.cut, name: "cut.toCut" },
  { icon: MENU_ICONS.move, name: "cut.move", needs: "migration" },
  { icon: "goto", name: "action.goTo", needs: "worldMap" },
  { icon: "alert", name: "cut.icon.alert", needs: "worldMap" },
  { icon: "power", name: "cut.goal", needs: "worldMap" },
  { icon: "layers", name: "map.filter", needs: "worldMap" },
  { icon: "zoomIn", name: "action.zoomIn", needs: "worldMap" },
  { icon: "zoomOut", name: "action.zoomOut", needs: "worldMap" },
];

/**
 * Les icônes du tableau (`CutTable`) : le verdict de toutes vos cellules filles, le minuteur
 * d'une sortie, le tri, le retour à la coupe. Son « ? » ne nomme qu'elles, et les camps (G-60) ;
 * `ally` y est le verdict d'un allié.
 */
const TABLE_SHOWN: ReadonlySet<CutIcon> = new Set<CutIcon>([
  "won",
  "beaten",
  "maybe",
  "spy",
  "harvest",
  "ally",
  "rest",
  "approach",
  "clash",
  "homeward",
  "route",
  "defense",
  MENU_ICONS.cut,
]);

/** Ce que nomme le « ? » du tableau : les seules icônes que le tableau montre. */
export function tableNames(names: readonly CutIconName[]): CutIconName[] {
  return names.filter((entry) => TABLE_SHOWN.has(entry.icon));
}

/** Ce que le « ? » nomme à ce palier : seulement ce qui existe déjà à l'écran (F-03). */
export function namesAt<T extends { readonly needs?: UiElementId }>(
  names: readonly T[],
  tier: number,
): T[] {
  return names.filter((entry) => entry.needs === undefined || isVisible(entry.needs, tier));
}

/** L'icône de chaque calque. */
export const LAYER_ICONS: Readonly<Record<MapLayer, CutIcon>> = {
  marches: "march",
  allies: "ally",
  rivals: "rival",
  deposits: "deposit",
};
