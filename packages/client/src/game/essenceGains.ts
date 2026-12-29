import { paidToday } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import { ESSENCE_SOURCES, FIGHT_ESSENCES } from "@o27/data";
import type { EssenceSource, OrderType } from "@o27/data";
import { essencesFact } from "./essenceReport";
import type { Fact } from "./facts";
import { countOf, fillText, translate } from "./text";
import type { Lang } from "./text";
import { isOrderOpen } from "./unlock";

const ORDERS = {
  revenge: "sendRaid",
  leviathan: "huntLeviathan",
  newFoe: "sendRaid",
  repelled: "sendRaid",
} as const satisfies Readonly<Record<EssenceSource, OrderType>>;

export interface EssenceWay {
  readonly source: EssenceSource;
  readonly name: string;
  readonly gain: Fact;
  readonly today: Fact;
}

export function essenceWays(lang: Lang, state: PlayerState): readonly EssenceWay[] {
  const open = ESSENCE_SOURCES.filter((source) => isOrderOpen(ORDERS[source], state.tier));
  return open.map((source) => {
    const { essences, perDay } = FIGHT_ESSENCES.gains[source];
    const values = { n: paidToday(state, source, state.now), max: perDay };
    return {
      source,
      name: fillText(translate(lang, `essence.way.${source}`), {
        hours: FIGHT_ESSENCES.revengeHours,
      }),
      gain: essencesFact(lang, essences),
      today: {
        label: fillText(translate(lang, "essence.today"), values),
        parts: [
          {
            name: translate(lang, "essence.todayShort"),
            text: countOf(lang, values.n, values.max),
          },
        ],
      },
    };
  });
}
