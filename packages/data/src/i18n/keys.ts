/** Des clés de texte construites sans collage : chaque clé est écrite en entier et vérifiée. */
import type { TextKey } from "./fr";

/** Le nom de chaque zone de l'océan, de la plus profonde (0) à la terre ferme (la dernière). */
export const ZONE_NAME_KEYS = [
  "zone.0.name",
  "zone.1.name",
  "zone.2.name",
  "zone.3.name",
  "zone.4.name",
] as const satisfies readonly TextKey[];

/** La clé du nom d'une zone ; hors des bornes, la plus proche. */
export function zoneNameKey(zone: number): TextKey {
  const last = ZONE_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(zone)));
  return ZONE_NAME_KEYS[index] ?? ZONE_NAME_KEYS[0];
}
