import { boostsReady } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { marchViews } from "@o27/core/marches-page";
import { BALANCE } from "@o27/data";
import { GUIDE_TIPS } from "@o27/data/guide";
import type { GuideTip, GuideWait } from "@o27/data/guide";
import { isVisible } from "./unlock";

export const tipMark = (tip: GuideTip): string => `tip.${tip.id}`;

const NEEDS = {
  boost: (state: PlayerState): boolean => boostsReady(state) > 0,
  lead: (state: PlayerState): boolean => marchViews(state).some(({ lead }) => lead !== null),
} as const;

const TIP_FILL: Readonly<Record<string, { readonly n: number }>> = {
  marches: { n: BALANCE.sorties.places },
  weak: { n: BALANCE.hunt.strongMultiplier },
};

export const tipFill = (tip: GuideTip): { readonly n: number } | undefined => TIP_FILL[tip.id];

export function nextTip(
  state: PlayerState,
  seen: ReadonlySet<string>,
  wait: GuideWait,
): GuideTip | null {
  const open = GUIDE_TIPS.filter(
    (tip) =>
      !seen.has(tipMark(tip)) &&
      isVisible(tip.ui, state.tier) &&
      (tip.needs === undefined || NEEDS[tip.needs](state)),
  );
  return (
    open.find((tip) => tip.first === wait) ?? open.find((tip) => tip.first === undefined) ?? null
  );
}
