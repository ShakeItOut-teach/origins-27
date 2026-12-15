/**
 * Le nom et le texte d'un événement de zone pour ce joueur. Une lignée sortie des eaux reste sur
 * la même carte, mais lit chaque événement sous son nom de terre : éruption volcanique, prairie
 * en fleur, grand prédateur, nuée de cendres (ADR 0115, décision 5).
 */
import { onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { LAND_WORD_KEYS, ZONE_EVENT_KEYS } from "@o27/data";
import type { TextKey, ZoneEventKind } from "@o27/data";

export function zoneEventKeys(
  state: PlayerState,
  kind: ZoneEventKind,
): { readonly name: TextKey; readonly text: TextKey } {
  return ZONE_EVENT_KEYS[kind][onLand(state) ? "land" : "sea"];
}

/** Les mots de la mer qui ont une forme de terre ; les autres se lisent pareil partout. */
const LAND_WORDS: Readonly<Partial<Record<TextKey, TextKey>>> = LAND_WORD_KEYS;

/**
 * Ce qui parle d'un événement (une alerte, un rapport, un coffre, une nouvelle) : sur la terre
 * ferme (`land`, donné par `onLand`), sa forme de terre quand elle existe.
 */
export function landWordKey(land: boolean, key: TextKey): TextKey {
  return land ? (LAND_WORDS[key] ?? key) : key;
}

/** La note d'une frappe du Léviathan, ou du grand prédateur sur la terre ferme. */
export function strikeNoteKey(state: PlayerState, repelled: boolean): TextKey {
  return landWordKey(
    onLand(state),
    repelled ? "event.leviathan.repelled" : "event.leviathan.struck",
  );
}
