import {
  FIGURE_IDS,
  OUTLINE_IDS,
  PLAIN_PORTRAIT,
  PORTRAIT,
  WATER_IDS,
  isHeroFigure,
} from "@o27/data";
import type { ApexLineage, Portrait } from "@o27/data";
import type { ApexTitle, OrderErrorCode, PlayerState, Step } from "./types";

function titleLineage({ apexTitle }: PlayerState): ApexLineage | null {
  return apexTitle === "none" ? null : apexTitle;
}

export function shownPortrait(state: PlayerState): Portrait {
  if (state.portrait !== null) return state.portrait;
  const lineage = titleLineage(state);
  if (lineage === null) return PLAIN_PORTRAIT;
  return { figure: lineage, water: "night", outline: "ferns" };
}

function figureEarned(state: PlayerState, figure: Portrait["figure"]): boolean {
  if (figure === "cell") return true;
  if (isHeroFigure(figure)) return state.heroes.owned[figure] !== undefined;
  return state.apexTitle === figure;
}

function outlineEarned(state: PlayerState, outline: Portrait["outline"]): boolean {
  switch (outline) {
    case "membrane":
    case "cilia":
      return true;
    case "cuirass":
      return state.counters.attacksRepelled >= PORTRAIT.cuirassRepelled;
    case "ferns":
      return titleLineage(state) !== null;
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
