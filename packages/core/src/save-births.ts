/**
 * Les naissances dans la sauvegarde : le lot qui naît. Une forme inattendue est refusée
 * (règle B-20).
 */
import { TROOP_IDS } from "@o27/data";
import { SAVE_VERSION } from "./save-version";
import type { Training } from "./types";

/** Les versions de l'état que ce moteur sait relire, de la toute première à la sienne. */
export const KNOWN_VERSIONS: readonly number[] = Array.from(
  { length: SAVE_VERSION },
  (_, index) => index + 1,
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function writeTraining(training: Training | null): Training | null {
  return training === null
    ? null
    : { troop: training.troop, remaining: training.remaining, nextAt: training.nextAt };
}

export function readTraining(value: unknown): Training | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : naissances");
  const troop = TROOP_IDS.find((id) => id === value.troop);
  const { remaining, nextAt } = value;
  if (troop === undefined || !isCount(remaining) || remaining < 1 || !isCount(nextAt)) {
    throw new TypeError("sauvegarde invalide : naissances");
  }
  return { troop, remaining, nextAt };
}
