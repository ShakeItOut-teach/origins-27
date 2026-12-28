import type { PlayerState } from "./types";

type Trace = Pick<PlayerState, "tutorialRewards" | "beatenRivals" | "sorties" | "reports">;

export function writeFirstRaid(state: PlayerState): { firstRaidDone?: true } {
  return state.firstRaidDone ? { firstRaidDone: true } : {};
}

const hasRaided = (state: Trace): boolean =>
  state.tutorialRewards.includes("Attack") ||
  state.beatenRivals.length > 0 ||
  state.sorties.some((sortie) => sortie.type === "raid") ||
  state.reports.some((report) => report.kind === "raid");

export function withFirstRaid(
  raw: Readonly<Record<string, unknown>>,
  version: number,
  state: PlayerState,
): PlayerState {
  if (version < 46) return { ...state, firstRaidDone: hasRaided(state) };
  const { firstRaidDone = false } = raw;
  if (typeof firstRaidDone !== "boolean")
    throw new TypeError("sauvegarde invalide : première attaque");
  return { ...state, firstRaidDone };
}
