import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { sheetLegend } from "../game/sheetLegend";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { useReveal } from "../game/useReveal";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { IconLegend, LegendButton } from "./IconLegend";
import "./SheetLegend.css";

export function SheetHelp(props: {
  readonly legend: ReturnType<typeof useLegend>;
  readonly lang: Lang;
}) {
  const { legend, lang } = props;
  const label = translate(lang, "sheet.about");
  return <LegendButton legend={legend} label={label} className="legend-button sheet-help" />;
}

export function SheetLegend(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
}) {
  const { state, id, lang, legend } = props;
  const place = useReveal(legend.open, "start");
  if (!legend.open) return null;
  return (
    <div ref={place} className="sheet-legend" data-testid="sheet-legend">
      <IconLegend
        legend={legend}
        label={translate(lang, "sheet.about")}
        entries={sheetLegend(state, id, lang)}
        lead={
          <>
            <GainList {...{ state, id, lang }} />
            <FurtherNote {...{ state, id, lang }} />
          </>
        }
      />
    </div>
  );
}
