import {
  APEX_LINEAGES,
  FIGURE_IDS,
  HERO_IDS,
  OUTLINE_IDS,
  PLAIN_PORTRAIT,
  PORTRAIT,
  WATER_IDS,
} from "@o27/data";
import type { Portrait } from "@o27/data";
import type { ApexTitle, OrderErrorCode, PlayerState, Step } from "./types";

export function shownPortrait(state: PlayerState): Portrait {
  const { portrait, apexTitle } = state;
  if (portrait !== null) return portrait;
  if (apexTitle === null || apexTitle === "none") return PLAIN_PORTRAIT;
  return { figure: apexTitle, water: "night", outline: "ferns" };
}

function figureEarned(state: PlayerState, figure: Portrait["figure"]): boolean {
  if (figure === "cell") return true;
  const hero = HERO_IDS.find((id) => id === figure);
  return hero === undefined ? state.apexTitle === figure : state.heroes.owned[hero] !== undefined;
}

function outlineEarned(state: PlayerState, outline: Portrait["outline"]): boolean {
  switch (outline) {
    case "membrane":
    case "cilia":
      return true;
    case "cuirass":
      return state.counters.attacksRepelled >= PORTRAIT.cuirassRepelled;
    case "ferns":
      return APEX_LINEAGES.some((lineage) => lineage === state.apexTitle);
  }
}

export function choosePortrait(
  state: PlayerState,
  { figure, water, outline }: Portrait,
): Step | { readonly error: OrderErrorCode } {
  if (!figureEarned(state, figure) || !outlineEarned(state, outline)) return { error: "notEarned" };
  return { state: { ...state, portrait: { figure, water, outline } }, events: [] };
}

export function withApexTitle(state: PlayerState, apexTitle: ApexTitle): PlayerState {
  return state.apexTitle === null ? { ...state, apexTitle } : state;
}

export function readShownPortrait(raw: unknown): Portrait {
  if (typeof raw !== "object" || raw === null) return PLAIN_PORTRAIT;
  const { figure, water, outline }: Partial<Record<keyof Portrait, unknown>> = raw;
  return {
    figure: FIGURE_IDS.find((known) => known === figure) ?? PLAIN_PORTRAIT.figure,
    water: WATER_IDS.find((known) => known === water) ?? PLAIN_PORTRAIT.water,
    outline: OUTLINE_IDS.find((known) => known === outline) ?? PLAIN_PORTRAIT.outline,
  };
}
