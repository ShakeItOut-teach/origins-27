/** Des clés de texte construites sans collage : chaque clé est écrite en entier et vérifiée. */
import type { RewardChestKind } from "../ids";
import type { TextKey } from "./fr";

/** Le nom de chaque zone de l'océan, de la plus profonde (0) à la terre ferme (la dernière). */
export const ZONE_NAME_KEYS = [
  "zone.0.name",
  "zone.1.name",
  "zone.2.name",
  "zone.3.name",
  "zone.4.name",
] as const satisfies readonly TextKey[];

/** Le nom savant de chaque zone, de la plus profonde (0) à la terre ferme (la dernière). */
export const ZONE_SCIENCE_KEYS = [
  "zone.0.science",
  "zone.1.science",
  "zone.2.science",
  "zone.3.science",
  "zone.4.science",
] as const satisfies readonly TextKey[];

/** La clé du nom savant d'une zone ; hors des bornes, la plus proche. */
export function zoneScienceKey(zone: number): TextKey {
  const last = ZONE_SCIENCE_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(zone)));
  return ZONE_SCIENCE_KEYS[index] ?? ZONE_SCIENCE_KEYS[0];
}

/** La clé du nom d'une zone ; hors des bornes, la plus proche. */
export function zoneNameKey(zone: number): TextKey {
  const last = ZONE_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(zone)));
  return ZONE_NAME_KEYS[index] ?? ZONE_NAME_KEYS[0];
}

/** Le nom de chaque ligue, de la plus haute (0) à la plus basse. */
export const LEAGUE_NAME_KEYS = [
  "league.0.name",
  "league.1.name",
  "league.2.name",
  "league.3.name",
  "league.4.name",
  "league.5.name",
] as const satisfies readonly TextKey[];

/** La clé du nom d'une ligue ; hors des bornes, la plus proche. */
export function leagueNameKey(league: number): TextKey {
  const last = LEAGUE_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(league)));
  return LEAGUE_NAME_KEYS[index] ?? LEAGUE_NAME_KEYS[0];
}

/** Le nom de chaque sorte de coffre. */
export const CHEST_KIND_KEYS = {
  quest: "chest.kind.quest",
  challenge: "chest.kind.challenge",
  league: "chest.kind.league",
  leviathan: "chest.kind.leviathan",
  contest: "chest.kind.contest",
  apex: "chest.kind.apex",
} as const satisfies Record<RewardChestKind, TextKey>;
