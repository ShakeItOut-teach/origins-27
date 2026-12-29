import { ORGANELLE_IDS } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import type { Construction } from "./types";

export function writeConstruction(construction: Construction | null): Construction | null {
  return construction === null
    ? null
    : {
        organelle: construction.organelle,
        toLevel: construction.toLevel,
        endsAt: construction.endsAt,
        helped: construction.helped,
      };
}

export function readConstruction(value: unknown): Construction | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : chantier");
  const organelle = ORGANELLE_IDS.find((id) => id === value.organelle);
  const { toLevel, endsAt } = value;
  if (organelle === undefined || !isCount(toLevel) || !isCount(endsAt)) {
    throw new TypeError("sauvegarde invalide : chantier");
  }
  return { organelle, toLevel, endsAt, helped: value.helped === true };
}
