/**
 * Le nom et le texte d'un événement de zone pour ce joueur. Une lignée sortie des eaux reste sur
 * la même carte, mais lit chaque événement sous son nom de terre : éruption volcanique, prairie
 * en fleur, grand prédateur, nuée de cendres (ADR 0115, décision 5).
 */
import { onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ZONE_EVENT_KEYS } from "@o27/data";
import type { TextKey, ZoneEventKind } from "@o27/data";

export function zoneEventKeys(
  state: PlayerState,
  kind: ZoneEventKind,
): { readonly name: TextKey; readonly text: TextKey } {
  return ZONE_EVENT_KEYS[kind][onLand(state) ? "land" : "sea"];
}
