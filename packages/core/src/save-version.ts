/**
 * La version de sauvegarde que ce moteur écrit : la plus récente qu'il sait relire (règle B-20).
 * Le site s'en sert pour reconnaître une partie écrite par un serveur plus récent que lui, et
 * proposer de recharger au lieu de réessayer sans fin (règle C-16, tâche R-06).
 */
import type { PlayerState } from "./types";

/** Typée par l'état : changer la version de la sauvegarde oblige à changer celle-ci. */
export const SAVE_VERSION: PlayerState["version"] = 32;

/** Une partie (déjà lue en JSON) écrite dans une version plus récente que ce moteur. */
export function isNewerSave(value: unknown): boolean {
  if (typeof value !== "object" || value === null || !("version" in value)) return false;
  const { version } = value;
  return typeof version === "number" && Number.isSafeInteger(version) && version > SAVE_VERSION;
}

/**
 * Les versions 29 et 30 (les héros) et la version 31 (les récits, ADR 0146) ont été écrites en
 * parallèle, chacune sur la forme de la 28 ; la 32 les réunit. Une partie de la version 31 n'a donc
 * ni le coffre de plus des tâches (29) ni les recherches des héros (30) : `true` si une partie de
 * cette version a ce qu'a apporté la version `since` des héros.
 */
export function hasHeroShape(version: number, since: 29 | 30): boolean {
  return version >= since && version !== 31;
}
