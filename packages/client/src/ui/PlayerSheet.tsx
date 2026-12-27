import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useContext, useState } from "react";
import { Friends } from "../game/friendDesk";
import { endFriendship, sharedFriendsBook } from "../game/friendsBook";
import type { AskFriends } from "../game/friendsBook";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { PageFrame } from "../game/pageFrame";
import { UNKNOWN, playerFacts } from "../game/playerFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useFriendBond } from "../game/useFriendBond";
import { EndFriendship } from "./EndFriendship";
import { FriendAction } from "./FriendAction";
import { PlayerCard } from "./PlayerCard";
import { SheetFrame } from "./SheetFrame";

export interface MetFriend {
  readonly id: number;
  readonly ask: AskFriends;
}

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: number;
  readonly toldName?: string;
  readonly friend?: MetFriend | undefined;
  readonly onClose: () => void;
}

export function PlayerSheet({ state, lang, slot, toldName, friend, onClose }: Props) {
  const [ending, setEnding] = useState(false);
  const desk = useContext(Friends);
  const met = desk === null || friend !== undefined ? null : desk;
  const link = useFriendBond({
    ...{ state, slot },
    book: met === null ? null : sharedFriendsBook(met.ask, met.store.friendPageAsked),
    onSeen: met?.store.friendRequestSeen,
  });
  const told = toldName !== undefined && !humansBySlot(state).has(slot);
  const facts = told ? UNKNOWN : playerFacts(state, slot);
  const { place } = facts;
  const name = facts.name ?? toldName ?? translate(lang, "battle.camp.unknown");
  const onMap =
    place === null || ending
      ? null
      : (): void => {
          noteGesture("playerMap");
          requestMapFocus({ x: place.x, y: place.y }, `o:${String(slot)}`);
          onClose();
        };
  return (
    <PageFrame.Provider value={false}>
      <SheetFrame
        title={name}
        testId="player-sheet"
        closeLabel={translate(lang, "action.close")}
        onClose={onClose}
        side
      >
        <PlayerCard {...{ lang, facts, onMap }} isMapQuiet={link?.leads === true}>
          {friend !== undefined && (
            <EndFriendship
              {...{ lang, name }}
              onAsk={setEnding}
              onEnd={() => endFriendship(friend.ask, friend.id)}
              onEnded={onClose}
            />
          )}
          {link !== null && (
            <FriendAction
              {...{ lang, name, link }}
              isQuiet={place !== null}
              onEnding={setEnding}
              onEnded={onClose}
            />
          )}
        </PlayerCard>
      </SheetFrame>
    </PageFrame.Provider>
  );
}
