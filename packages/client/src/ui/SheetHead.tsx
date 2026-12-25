import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { sheetHasLegend } from "../game/sheetLegend";
import type { SheetShown } from "../game/sheetLegend";
import { sheetShape } from "../game/sheetShape";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { GlyphClose } from "./GlyphClose";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SheetLevel } from "./SheetLevel";
import { SheetHelp, SheetLegend } from "./SlideParts";
import { TroopHelp } from "./TroopPanel";

export function SheetHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly shown: SheetShown;
  readonly legend: ReturnType<typeof useLegend>;
  readonly onClose: () => void;
  /** L'identifiant du titre, que la fenêtre (`Dialog`) relie par `aria-labelledby`. */
  readonly titleId?: string;
}) {
  const { state, lang, id, shown, legend } = props;
  const level = state.organelles[id];
  const { full } = sheetShape(id, level);
  const helped = !full && sheetHasLegend(state, id, shown);
  return (
    <>
      <div className="sheet-head">
        <span className="sheet-icon">
          <OrganelleGlyph id={id} />
        </span>
        <div>
          <h2 id={props.titleId}>{translate(lang, `organelle.${id}.name`)}</h2>
          {shown.level && <SheetLevel lang={lang} level={level} />}
          {full && <TroopHelp legend={legend} lang={lang} />}
          {helped && <SheetHelp legend={legend} lang={lang} />}
        </div>
        <GlyphClose label={translate(lang, "action.close")} onClose={props.onClose} />
      </div>
      {helped && <SheetLegend {...{ state, id, lang, shown, legend }} />}
    </>
  );
}
