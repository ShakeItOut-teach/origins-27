import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import { queuedLevels } from "../game/cellFacts";
import { sheetOffer } from "../game/sheetOffer";
import { sheetShownFor } from "../game/sheetLegend";
import type { Place } from "../game/tabs";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { BuildingNote } from "./BuildingNote";
import { SheetQueued } from "./SheetQueued";
import { TopRankNote } from "./TopRankNote";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly canUpgrade: boolean;
  readonly onOrder: (order: Order) => void;
  readonly onGo: (place: Place) => void;
}

export function SheetWorks({ state, id, lang, canUpgrade, onOrder, onGo }: Props) {
  const building = state.construction?.organelle === id ? state.construction : null;
  const { held, maxed, queueOpen } = sheetOffer(state, id, canUpgrade);
  return (
    <>
      {building && <BuildingNote {...{ state, lang, building, onOrder }} />}
      <SheetQueued {...{ state, id, lang }} />
      {queueOpen && held && !maxed && (
        <p className="sheet-note" data-testid="sheet-queue-full">
          {fillText(translate(lang, "queue.full"), { n: String(BALANCE.buildQueue.size) })}
        </p>
      )}
      {sheetShownFor(state, id).level &&
        maxed &&
        !building &&
        queuedLevels(state, id).length === 0 && <TopRankNote {...{ state, id, lang, onGo }} />}
    </>
  );
}
