/**
 * Ce que dit le « ? » de la carte (ADR 0143, règle du propriétaire du 20/12/2026 : « des icônes
 * à la place des mots. Un petit point d'interrogation pour que les gens comprennent ce que sont
 * tous ces icônes ») : chaque icône de la coupe, de la fiche et du tableau, et son nom. C'est le
 * seul endroit où ces noms s'écrivent à l'écran ; ailleurs, ils ne sont dits qu'à voix haute.
 */
import type { TextKey } from "@o27/data";
import type { MapLayer } from "./mapFilter";

export type CutIcon =
  | "wild"
  | "rival"
  | "ally"
  | "attack"
  | "guard"
  | "win"
  | "lose"
  | "maybe"
  | "spy"
  | "fit"
  | "add"
  | "outbound"
  | "inbound"
  | "rest"
  | "route"
  | "deposit"
  | "goto"
  | "layers"
  | "table"
  | "relocate";

export interface CutIconName {
  readonly icon: CutIcon;
  readonly name: TextKey;
  /** Le camp, dont la pastille de couleur précède l'icône. */
  readonly side?: "pve" | "pvp" | "ally";
}

/** Qui est qui : l'icône double la couleur (G-57). Les autres joueurs et les alliés : l'océan ouvert. */
export const SIDE_NAMES: readonly CutIconName[] = [
  { icon: "wild", name: "cut.legend.pve", side: "pve" },
  { icon: "rival", name: "cut.legend.pvp", side: "pvp" },
  { icon: "ally", name: "cut.legend.ally", side: "ally" },
];

/** Les icônes du combat, de la marche et des outils. */
export const ICON_NAMES: readonly CutIconName[] = [
  { icon: "attack", name: "cut.icon.attack" },
  { icon: "guard", name: "cut.icon.guard" },
  { icon: "win", name: "cut.fore.win" },
  { icon: "lose", name: "cut.fore.lose" },
  { icon: "maybe", name: "cut.fore.maybe" },
  { icon: "spy", name: "cut.fore.spy" },
  { icon: "fit", name: "cut.fore.justEnough" },
  { icon: "add", name: "cut.fore.add" },
  { icon: "outbound", name: "cut.icon.out" },
  { icon: "inbound", name: "cut.icon.back" },
  { icon: "rest", name: "cut.icon.rest" },
  { icon: "route", name: "cut.sort.trip" },
  { icon: "deposit", name: "map.layer.deposits" },
  { icon: "goto", name: "action.goTo" },
  { icon: "layers", name: "map.filter" },
  { icon: "table", name: "cut.toTable" },
  { icon: "relocate", name: "cut.move" },
];

/** L'icône de chaque calque. */
export const LAYER_ICONS: Readonly<Record<MapLayer, CutIcon>> = {
  marches: "outbound",
  allies: "ally",
  rivals: "rival",
  deposits: "deposit",
};
