import { isRecord } from "./save-guards";
import type { PlayerState } from "./types";

type Raw = Readonly<Record<string, unknown>>;

export function writeFirstRaid(state: PlayerState): { firstRaidDone?: true } {
  return state.firstRaidDone ? { firstRaidDone: true } : {};
}

const listed = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? (value as readonly unknown[]) : [];

const hasRaided = (raw: Raw): boolean =>
  listed(raw.tutorialRewards).includes("Attack") ||
  listed(raw.beatenRivals).length > 0 ||
  isRecord(raw.raid) ||
  listed(raw.sorties).some((sortie) => isRecord(sortie) && sortie.type === "raid") ||
  listed(raw.reports).some((report) => isRecord(report) && report.kind === "raid");

export function readFirstRaid(raw: Raw): boolean {
  if (typeof raw.version !== "number" || raw.version < 46) return hasRaided(raw);
  const { firstRaidDone = false } = raw;
  if (typeof firstRaidDone !== "boolean")
    throw new TypeError("sauvegarde invalide : première attaque");
  return firstRaidDone;
}
