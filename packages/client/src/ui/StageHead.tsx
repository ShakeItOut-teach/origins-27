import type { ReactNode, RefObject } from "react";
import type { LegendEntry } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import type { DialogClose } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { IconLegend, LegendButton } from "./IconLegend";
import "./HeroCaps.css";
import "./StageHead.css";

export function StageHead(props: {
  readonly lang: Lang;
  readonly titleId: string;
  readonly title: ReactNode;
  readonly legend: ReturnType<typeof useLegend>;
  readonly entries: readonly LegendEntry[];
  readonly close: DialogClose;
  readonly top?: RefObject<HTMLDivElement | null>;
  readonly note?: ReactNode;
  readonly children?: ReactNode;
}) {
  const { lang, legend } = props;
  return (
    <div ref={props.top} className="stage-head">
      <h2 id={props.titleId} className="hero-caps">
        {props.title}
      </h2>
      <LegendButton legend={legend} label={translate(lang, "legend.open")} />
      <GlyphClose {...props.close} />
      <IconLegend legend={legend} label={translate(lang, "legend.title")} entries={props.entries}>
        {props.note}
      </IconLegend>
      {props.children}
    </div>
  );
}
