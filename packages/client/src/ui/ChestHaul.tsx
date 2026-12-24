import type { RefObject } from "react";
import { chestGains } from "../game/chestGains";
import type { ChestLoot } from "../game/chestLoot";
import { factIcons, legendOf } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { ChestSummary } from "./ChestSummary";
import type { DialogClose } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { IconLegend, LegendButton } from "./IconLegend";
import "./StageHead.css";

export function ChestHaul(props: {
  readonly loot: ChestLoot;
  readonly lang: Lang;
  readonly titleId: string;
  readonly close: DialogClose;
  readonly list: RefObject<HTMLUListElement | null>;
  readonly main: RefObject<HTMLButtonElement | null>;
}) {
  const { loot, lang, close } = props;
  const legend = useLegend("legendCapsule");
  const gains = chestGains(lang, loot);
  const icons = factIcons(gains.map(({ fact }) => fact));
  return (
    <>
      <div className="stage-head">
        <h2 id={props.titleId}>{translate(lang, "hero.summaryTitle")}</h2>
        <LegendButton legend={legend} label={translate(lang, "legend.open")} />
        <GlyphClose {...close} />
        <IconLegend
          legend={legend}
          label={translate(lang, "legend.title")}
          entries={legendOf(lang, icons)}
        />
      </div>
      <ChestSummary
        lang={lang}
        testId="chest-summary"
        gains={gains.map(({ kind, fact }) => ({
          fact,
          flight: kind === "boosts" ? undefined : kind,
        }))}
        list={props.list}
        main={props.main}
        onContinue={close.onClose}
      />
    </>
  );
}
