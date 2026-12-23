import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { queuedLevels } from "../game/cellFacts";
import { sheetOffer } from "../game/sheetOffer";
import { sheetShownFor } from "../game/sheetLegend";
import type { Place } from "../game/tabs";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TopRankNote } from "./TopRankNote";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly canUpgrade: boolean;
  readonly onGo: (place: Place) => void;
}

export function SheetRefusal({ state, id, lang, canUpgrade, onGo }: Props) {
  const { held, maxed, queueOpen } = sheetOffer(state, id, canUpgrade);
  if (queueOpen && held && !maxed)
    return (
      <p className="sheet-note" data-testid="sheet-queue-full">
        {fillText(translate(lang, "queue.full"), { n: String(BALANCE.buildQueue.size) })}
      </p>
    );
  const working = state.construction?.organelle === id || queuedLevels(state, id).length > 0;
  if (!maxed || working || !sheetShownFor(state, id).level) return null;
  return <TopRankNote {...{ state, id, lang, onGo }} />;
}
