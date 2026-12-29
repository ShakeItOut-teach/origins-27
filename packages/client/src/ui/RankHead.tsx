import type { PlayerState } from "@o27/core";
import { legendOf } from "../game/facts";
import { rankIcons } from "../game/priceIcons";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResearchHead } from "./ResearchHead";

export function RankHead({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const icons = rankIcons(state);
  return (
    <ResearchHead
      {...{ state, lang }}
      title={translate(lang, "rub.troops")}
      gesture="legendDrills"
      helped={icons.length > 0}
      own={() => legendOf(lang, icons)}
    />
  );
}
