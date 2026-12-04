/**
 * La version de sauvegarde que ce moteur écrit : la plus récente qu'il sait relire (règle B-20).
 * Le site s'en sert pour reconnaître une partie écrite par un serveur plus récent que lui, et
 * proposer de recharger au lieu de réessayer sans fin (règle C-16, tâche R-06).
 */
import type { PlayerState } from "./types";

/** Typée par l'état : changer la version de la sauvegarde oblige à changer celle-ci. */
export const SAVE_VERSION: PlayerState["version"] = 12;

/** Une partie (déjà lue en JSON) écrite dans une version plus récente que ce moteur. */
export function isNewerSave(value: unknown): boolean {
  if (typeof value !== "object" || value === null || !("version" in value)) return false;
  const { version } = value;
  return typeof version === "number" && Number.isSafeInteger(version) && version > SAVE_VERSION;
}
