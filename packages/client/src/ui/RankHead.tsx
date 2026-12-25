import type { PlayerState } from "@o27/core";
import { useMemo } from "react";
import { legendOf } from "../game/facts";
import { useArrived } from "../game/pageFrame";
import { rankPriceIcons } from "../game/priceIcons";
import { rankStep } from "../game/rankResearch";
import { arrivalLegend } from "../game/sheetLegend";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ArrivalGains } from "./ArrivalGains";
import { IconLegend, LegendButton } from "./IconLegend";
import { PageHead } from "./PageHead";

export function RankHead({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const legend = useLegend("legendDrills");
  const arrived = useArrived();
  const offered = rankStep(state).kind === "offer";
  const shown = offered && legend.open;
  const entries = useMemo(
    () => (shown ? arrivalLegend(state, arrived, lang, legendOf(lang, rankPriceIcons(state))) : []),
    [shown, arrived, state, lang],
  );
  const help = <LegendButton legend={legend} label={translate(lang, "legend.open")} />;
  return (
    <>
      <div className="research-head">
        <PageHead title={translate(lang, "rub.troops")} {...(offered ? { help } : {})} />
      </div>
      {offered && (
        <IconLegend
          {...{ legend, entries }}
          label={translate(lang, "legend.title")}
          lead={<ArrivalGains {...{ state, lang }} />}
        />
      )}
    </>
  );
}
