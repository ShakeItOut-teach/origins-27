import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import { levelView } from "../game/levelButton";
import type { LevelOrder } from "../game/levelButton";
import type { ResearchPart } from "../game/research";
import { sheetShape } from "../game/sheetShape";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useLegend } from "../game/useLegend";
import { Dialog } from "./Dialog";
import { LevelNotes } from "./LevelNotes";
import { NucleusPart } from "./NucleusPart";
import { SheetHead } from "./SheetHead";
import { SheetWorks } from "./SlideParts";
import { TroopPanel } from "./TroopPanel";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean | undefined;
  readonly onClose: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onResearch: (part: ResearchPart) => void;
  readonly onGo: (place: Place) => void;
  readonly onAct: (order: LevelOrder) => void;
}

export function OrganelleSheet(props: Props) {
  const { state, id, lang, onClose, onOpen, onGo, onAct, onOrder } = props;
  const shape = sheetShape(id, state.organelles[id]);
  const legend = useLegend(shape.gesture, `${id} ${shape.gesture}`);
  const view = levelView(state, id);
  const canUpgrade = isVisible("upgradeButton", state.tier);
  const notes = <LevelNotes {...{ state, id, lang, view, onAct, enter: !shape.full }} />;
  const pinned = shape.full && view.running === null;
  const works = (
    <>
      <SheetWorks {...{ state, id, lang, onOrder }} />
      {!pinned && notes}
    </>
  );
  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className={`sheet organelle-sheet of-${id}${shape.full ? " is-full" : ""}`}
      testId="sheet"
      close={{ label: translate(lang, "action.close"), onClose }}
    >
      {(titleId) => (
        <>
          <SheetHead {...{ state, lang, id, view, legend, onAct, onClose, titleId }} />
          {shape.full ? (
            <TroopPanel
              {...{ state, id, lang, legend, onOrder, onOpen, onGo }}
              notes={pinned ? notes : null}
              onResearch={() => {
                props.onResearch("troops");
              }}
            >
              {works}
            </TroopPanel>
          ) : (
            <>
              {works}
              <p className="sheet-role">{translate(lang, `organelle.${id}.role`)}</p>
              {id === "nucleus" && <NucleusPart {...{ state, lang, canUpgrade, onOrder }} />}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
