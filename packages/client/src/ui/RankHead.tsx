import type { PlayerState } from "@o27/core";
import { legendOf } from "../game/facts";
import { rankPriceIcons } from "../game/priceIcons";
import { rankStep } from "../game/rankResearch";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResearchHead } from "./ResearchHead";

export function RankHead({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  return (
    <ResearchHead
      {...{ state, lang }}
      title={translate(lang, "rub.troops")}
      gesture="legendDrills"
      helped={rankStep(state).kind === "offer"}
      own={() => legendOf(lang, rankPriceIcons(state))}
    />
  );
}
