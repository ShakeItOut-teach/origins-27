import type { PlayerState } from "@o27/core";
import type { LegendEntry } from "../game/facts";
import { useArrived } from "../game/pageFrame";
import { arrivalLegend } from "../game/sheetLegend";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ArrivalGains } from "./ArrivalGains";
import { IconLegend, LegendButton } from "./IconLegend";
import { PageHead } from "./PageHead";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly title: string;
  readonly helped: boolean;
  readonly own: () => LegendEntry[];
}

export function ResearchHead({ state, lang, title, helped, own }: Props) {
  const legend = useLegend("legendDrills");
  const arrived = useArrived();
  const entries = helped && legend.open ? arrivalLegend(state, arrived, lang, own()) : [];
  const help = <LegendButton legend={legend} label={translate(lang, "legend.open")} />;
  return (
    <>
      <div className="research-head">
        <PageHead title={title} {...(helped ? { help } : {})} />
      </div>
      {helped && (
        <IconLegend
          {...{ legend, entries }}
          label={translate(lang, "legend.title")}
          lead={<ArrivalGains {...{ state, lang }} />}
        />
      )}
    </>
  );
}
