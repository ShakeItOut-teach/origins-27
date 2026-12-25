import type { PlayerState } from "@o27/core";
import type { Gesture } from "@o27/data";
import type { ReactNode } from "react";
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
  readonly gesture: Gesture;
  readonly helped: boolean;
  readonly own: () => LegendEntry[];
  readonly intro?: ReactNode;
  readonly children?: ReactNode;
}

export function ResearchHead(props: Props) {
  const { state, lang, title, gesture, helped, own, intro, children } = props;
  const legend = useLegend(gesture);
  const arrived = useArrived();
  const entries = helped && legend.open ? arrivalLegend(state, arrived, lang, own()) : [];
  const help = <LegendButton legend={legend} label={translate(lang, "legend.open")} />;
  return (
    <>
      <div className="research-head">
        <PageHead title={title} {...(helped ? { help } : {})} />
        {intro}
      </div>
      {helped && (
        <IconLegend
          {...{ legend, entries }}
          label={translate(lang, "legend.title")}
          lead={<ArrivalGains {...{ state, lang }} />}
        >
          {children}
        </IconLegend>
      )}
    </>
  );
}
