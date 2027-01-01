import type { UiElementId } from "./ids";
import type { frGuidePage } from "./i18n/fr/guide-page";

export const GUIDE_WAITS = ["expedition", "hunt", "raid"] as const;
export type GuideWait = (typeof GUIDE_WAITS)[number];

export interface GuideTip {
  readonly id: string;
  readonly say: Extract<keyof typeof frGuidePage, `guide.tip.${string}`>;
  readonly ui: UiElementId;
  readonly first?: GuideWait;
  readonly needs?: "boost" | "lead";
}

export const GUIDE_TIPS: readonly GuideTip[] = [
  { id: "rest", say: "guide.tip.rest", ui: "map", first: "expedition" },
  { id: "weak", say: "guide.tip.weak", ui: "hunt", first: "hunt" },
  { id: "carry", say: "guide.tip.carry", ui: "raid", first: "raid" },
  { id: "marches", say: "guide.tip.marches", ui: "map" },
  { id: "touch", say: "guide.tip.touch", ui: "cell" },
  { id: "boost", say: "guide.tip.boost", ui: "constructionTimer", needs: "boost" },
  { id: "lead", say: "guide.tip.lead", ui: "heroes", needs: "lead" },
  { id: "reports", say: "guide.tip.reports", ui: "reports" },
];
