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

export function titleLineage({ apexTitle }: PlayerState): ApexLineage | null {
  return apexTitle === "none" ? null : apexTitle;
}

export function shownPortrait(state: PlayerState): Portrait {
  if (state.portrait !== null) return state.portrait;
  const lineage = titleLineage(state);
  if (lineage === null) return PLAIN_PORTRAIT;
  return { figure: lineage, water: "night", outline: "ferns" };
}

export type PortraitGap =
  | { readonly kind: "hero" }
  | { readonly kind: "title" }
  | { readonly kind: "repelled"; readonly done: number; readonly needed: number };

export function figureGap(state: PlayerState, figure: Portrait["figure"]): PortraitGap | null {
  if (figure === "cell") return null;
  if (isHeroFigure(figure)) {
    return state.heroes.owned[figure] === undefined ? { kind: "hero" } : null;
  }
  return state.apexTitle === figure ? null : { kind: "title" };
}

export function outlineGap(state: PlayerState, outline: Portrait["outline"]): PortraitGap | null {
  switch (outline) {
    case "membrane":
    case "cilia":
      return null;
    case "cuirass": {
      const done = state.counters.attacksRepelled;
      const needed = PORTRAIT.cuirassRepelled;
      return done >= needed ? null : { kind: "repelled", done, needed };
    }
    case "ferns":
      return titleLineage(state) === null ? { kind: "title" } : null;
  }
}

export function choosePortrait(
  state: PlayerState,
  { figure, water, outline }: Portrait,
): Step | { readonly error: OrderErrorCode } {
  if (figureGap(state, figure) !== null || outlineGap(state, outline) !== null) {
    return { error: "notEarned" };
  }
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
