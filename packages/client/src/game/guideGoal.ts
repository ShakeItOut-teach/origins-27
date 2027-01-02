import { DAY_MS, openTier, ranking, seasonEndsAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { GuideAim } from "./guideAim";
import { organismName } from "./organismName";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export const goalDays = (state: PlayerState): number =>
  Math.max(1, Math.ceil((seasonEndsAt(state) - state.now) / DAY_MS));

export function placeSays(
  state: PlayerState,
  lang: Lang,
  power: Pick<ReturnType<typeof ranking>, "rows" | "mine"> | null = null,
): Pick<GuideAim, "say" | "fill"> | null {
  if (!isVisible("ranking", openTier(state))) return null;
  const { rows, mine } = power ?? ranking(state, "power");
  const next = rows[mine.rank - 2];
  const fill = { n: mine.rank, total: rows.length };
  if (next === undefined) return { say: "guide.placeFirst", fill };
  return { say: "guide.place", fill: { ...fill, name: organismName(lang, next.name) } };
}
