import { slotOf, slotRelation } from "@o27/core";
import type { OrderErrorCode, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { fillText, formatAway } from "./text";
import type { Lang } from "./text";

export function relationOf(state: PlayerState, rivalId: string) {
  const slot = slotOf(rivalId);
  return slot === null ? null : slotRelation(state, slot);
}

export function versusText(
  t: (key: TextKey) => string,
  lang: Lang,
  state: PlayerState,
  shield: number,
  code: OrderErrorCode | null,
): string | null {
  if (code === null) return null;
  if (code === "newcomer") return t("versus.newcomer");
  if (code === "tooWeak") return t("versus.tooWeak");
  if (code === "tooOften") {
    return fillText(t("versus.tooOften"), { n: String(BALANCE.rivals.versus.perTargetPerDay) });
  }
  if (code === "shielded") {
    return fillText(t("versus.shielded"), { t: formatAway(shield - state.now, lang) });
  }
  return t("state.human");
}
