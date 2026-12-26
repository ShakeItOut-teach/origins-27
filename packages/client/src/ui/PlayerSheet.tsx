import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { PageFrame } from "../game/pageFrame";
import { UNKNOWN, playerFacts } from "../game/playerFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PlayerCard } from "./PlayerCard";
import { SheetFrame } from "./SheetFrame";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: number;
  readonly toldName?: string;
  readonly onClose: () => void;
}

export function PlayerSheet({ state, lang, slot, toldName, onClose }: Props) {
  const told = toldName !== undefined && !humansBySlot(state).has(slot);
  const facts = told ? UNKNOWN : playerFacts(state, slot);
  const { place } = facts;
  const onMap =
    place === null
      ? null
      : (): void => {
          noteGesture("playerMap");
          requestMapFocus({ x: place.x, y: place.y }, `o:${String(slot)}`);
          onClose();
        };
  return (
    <PageFrame.Provider value={false}>
      <SheetFrame
        title={facts.name ?? toldName ?? translate(lang, "battle.camp.unknown")}
        testId="player-sheet"
        closeLabel={translate(lang, "action.close")}
        onClose={onClose}
        side
      >
        <PlayerCard {...{ lang, facts, onMap }} />
      </SheetFrame>
    </PageFrame.Provider>
  );
}
