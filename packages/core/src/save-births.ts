/**
 * Les naissances dans la sauvegarde : le lot qui naît, et la file des lots qui attendent
 * (version 22 de l'état, ADR 0096). Une forme inattendue est refusée (règle B-20).
 */
import { BALANCE, RESOURCE_IDS, TRAIN_COUNT_MAX, TROOP_IDS } from "@o27/data";
import { SAVE_VERSION } from "./save-version";
import type { PlayerState, QueuedTraining, Training } from "./types";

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

/** La file, écrite seulement quand elle n'est pas vide : une partie sans file s'écrit comme avant. */
export function writeTrainingQueue(state: PlayerState): { trainingQueue?: QueuedTraining[] } {
  if (state.trainingQueue.length === 0) return {};
  return {
    trainingQueue: state.trainingQueue.map((lot) => ({
      troop: lot.troop,
      count: lot.count,
      paid: { sugar: lot.paid.sugar, bricks: lot.paid.bricks, proteins: lot.paid.proteins },
    })),
  };
}

function readLot(value: unknown): QueuedTraining {
  if (!isRecord(value) || !isRecord(value.paid)) throw new TypeError("sauvegarde invalide : file");
  const troop = TROOP_IDS.find((id) => id === value.troop);
  const { count, paid } = value;
  const [sugar, bricks, proteins] = RESOURCE_IDS.map((id) => paid[id]);
  if (
    troop === undefined ||
    !isCount(count) ||
    count < 1 ||
    count > TRAIN_COUNT_MAX ||
    !isCount(sugar) ||
    !isCount(bricks) ||
    !isCount(proteins)
  ) {
    throw new TypeError("sauvegarde invalide : file");
  }
  return { troop, count, paid: { sugar, bricks, proteins } };
}

/**
 * La file des naissances. Avant la version 22, elle n'existait pas : rien n'attend. Une file
 * sans lot qui naît devant elle, ou plus longue que la file permise, est refusée.
 */
export function readTrainingQueue(raw: Readonly<Record<string, unknown>>): QueuedTraining[] {
  const known = typeof raw.version === "number" && raw.version >= 22;
  if (!known || raw.trainingQueue === undefined) return [];
  const value: unknown = raw.trainingQueue;
  if (!Array.isArray(value) || value.length > BALANCE.training.queueSize) {
    throw new TypeError("sauvegarde invalide : file");
  }
  if (value.length > 0 && raw.training === null) throw new TypeError("sauvegarde invalide : file");
  return value.map(readLot);
}
