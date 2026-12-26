import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { hasLevelLegend } from "../game/levelButton";
import type { LevelOrder, LevelView } from "../game/levelButton";
import { sheetShape } from "../game/sheetShape";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { GlyphClose } from "./GlyphClose";
import { LevelHead } from "./LevelHead";
import { SheetHelp, SheetLegend } from "./SlideParts";
import { TroopHelp } from "./TroopPanel";

export function SheetHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly view: LevelView;
  readonly legend: ReturnType<typeof useLegend>;
  readonly onAct: (order: LevelOrder) => void;
  readonly onClose: () => void;
  readonly titleId?: string;
}) {
  const { state, lang, id, view, legend, onAct } = props;
  const { full } = sheetShape(id, state.organelles[id]);
  const helped = !full && hasLevelLegend(state, id, view);
  return (
    <>
      <LevelHead
        {...{ state, lang, id, view, onAct, enter: !full }}
        title={<h2 id={props.titleId}>{translate(lang, `organelle.${id}.name`)}</h2>}
        help={
          <>
            {full && <TroopHelp id={id} legend={legend} lang={lang} />}
            {helped && <SheetHelp legend={legend} lang={lang} />}
          </>
        }
      >
        <GlyphClose label={translate(lang, "action.close")} onClose={props.onClose} />
      </LevelHead>
      {helped && <SheetLegend {...{ state, id, lang, legend }} />}
    </>
  );
}
