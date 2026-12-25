import { plannedLevel } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { canAfford } from "../game/afford";
import type { ResearchPart } from "../game/research";
import { sheetShownFor } from "../game/sheetLegend";
import { sheetOffer } from "../game/sheetOffer";
import { sheetShape } from "../game/sheetShape";
import type { Place } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { Dialog } from "./Dialog";
import { NucleusPart } from "./NucleusPart";
import { SheetHead } from "./SheetHead";
import { SheetOffer } from "./SheetOffer";
import { SheetWorks } from "./SlideParts";
import { TroopPanel } from "./TroopPanel";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly canUpgrade: boolean;
  readonly onOrder: (order: Order) => void;
  readonly onClose: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGoFurther: () => void;
  readonly onResearch: (part: ResearchPart) => void;
  readonly onGo: (place: Place) => void;
  readonly onAct: (
    order: { type: "build"; organelle: OrganelleId } | { type: "upgrade"; organelle: OrganelleId },
  ) => void;
}

export function OrganelleSheet({
  state,
  id,
  lang,
  canUpgrade,
  onClose,
  onOpen,
  onGoFurther,
  onResearch,
  onGo,
  onAct,
  onOrder,
}: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const level = state.organelles[id];
  const shown = sheetShownFor(state, id);
  const shape = sheetShape(id, level);
  const legend = useLegend(shape.gesture, `${id} ${shape.gesture}`);
  const planned = plannedLevel(state, id);
  const { offers, held, nextIn } = sheetOffer(state, id, canUpgrade);

  const offer = offers ? (
    <SheetOffer
      {...{ state, lang, id, level, planned, held, nextIn, onGoFurther, onOpen, onAct }}
      {...{ busy: state.construction !== null, capped: shown.capped }}
      affordable={canAfford(state, id, planned + 1)}
      pinned={shape.pinned}
    />
  ) : null;

  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className={`sheet organelle-sheet${shape.full ? " is-full" : ""}`}
      testId="sheet"
      close={{ label: t("action.close"), onClose }}
    >
      {(titleId) => (
        <>
          <SheetHead {...{ state, lang, id, shown, legend, onClose, titleId }} />
          {shape.full ? (
            <TroopPanel
              {...{ state, lang, legend, offer, onOrder, onOpen, onGo }}
              onResearch={() => {
                onResearch("troops");
              }}
            >
              <SheetWorks {...{ state, id, lang, canUpgrade, onOrder, onGo }} />
            </TroopPanel>
          ) : (
            <>
              <p className="sheet-role">{t(`organelle.${id}.role`)}</p>
              {id === "nucleus" && <NucleusPart {...{ state, lang, canUpgrade, onOrder }} />}
              <SheetWorks {...{ state, id, lang, canUpgrade, onOrder, onGo }} />
              {offer}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
