import { ORGANELLE_IDS } from "@o27/data";
import { withBirthStock } from "./birth-stock";
import { isCount, isRecord } from "./save-guards";
import { migratedOrganelles } from "./save-organelles";
import { levelDuration, topLevel } from "./stats";
import type { Construction, PlayerState } from "./types";

const FIRST_VERSION_WITH_DURATION = 52;

export function writeConstruction(construction: Construction | null): Construction | null {
  return construction === null
    ? null
    : {
        organelle: construction.organelle,
        toLevel: construction.toLevel,
        endsAt: construction.endsAt,
        durationMs: construction.durationMs,
        helped: construction.helped,
      };
}

function readConstruction(value: unknown, version: number, read: PlayerState): Construction | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : chantier");
  const organelle = ORGANELLE_IDS.find((id) => id === value.organelle);
  const { toLevel, endsAt } = value;
  if (organelle === undefined || !isCount(toLevel) || !isCount(endsAt)) {
    throw new TypeError("sauvegarde invalide : chantier");
  }
  const durationMs =
    version < FIRST_VERSION_WITH_DURATION
      ? Math.max(
          levelDuration(read, organelle, Math.min(toLevel, topLevel(organelle))),
          endsAt - read.now,
        )
      : value.durationMs;
  if (!isCount(durationMs)) throw new TypeError("sauvegarde invalide : chantier");
  return { organelle, toLevel, endsAt, durationMs, helped: value.helped === true };
}

export function migratedWithConstruction(
  version: number,
  value: unknown,
  read: PlayerState,
): PlayerState {
  const built = { ...read, construction: readConstruction(value, version, read) };
  return withBirthStock(version, migratedOrganelles(version, built));
}
