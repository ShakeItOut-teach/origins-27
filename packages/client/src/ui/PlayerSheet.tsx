import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useContext, useLayoutEffect, useState } from "react";
import { Friends } from "../game/friendDesk";
import { sharedFriendsBook } from "../game/friendsBook";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { useUnnamed } from "../game/nameVeil";
import { organismName } from "../game/organismName";
import { PageFrame } from "../game/pageFrame";
import { UNKNOWN, playerFacts } from "../game/playerFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useFriendBond } from "../game/useFriendBond";
import { EndFriendship } from "./EndFriendship";
import { FriendAction } from "./FriendAction";
import { FriendFights } from "./FriendFights";
import { PlayerCard, PlayerSpecies } from "./PlayerCard";
import { ReportName } from "./ReportName";
import { SheetFrame } from "./SheetFrame";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: number;
  readonly toldName?: string;
  readonly friend?: { readonly id: number };
  readonly onClose: () => void;
}

export function PlayerSheet({ state, lang, slot, toldName, friend, onClose }: Props) {
  const [ending, setEnding] = useState(false);
  const desk = useContext(Friends);
  const book = desk === null ? null : sharedFriendsBook(desk);
  const isTold = toldName !== undefined && !humansBySlot(state).has(slot);
  const known = isTold ? UNKNOWN : playerFacts(state, slot);
  const [met] = useState(known);
  const facts = useUnnamed(met.human && !known.human ? { ...met, place: null } : known);
  const { name: told } = useUnnamed({ name: toldName });
  const link = useFriendBond({
    ...{ state, slot, isNamed: toldName !== undefined || met.human },
    book: friend === undefined ? book : null,
    onSeen: desk?.store.friendRequestSeen,
  });
  const isAsking = link !== null;
  useLayoutEffect(() => {
    if (isAsking) book?.visit();
  }, [isAsking, book]);
  const { place } = facts;
  const name = organismName(lang, facts.name ?? told ?? translate(lang, "battle.camp.unknown"));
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
        under={<PlayerSpecies species={facts.species} />}
        testId="player-sheet"
        closeLabel={translate(lang, "action.close")}
        onClose={onClose}
        side
      >
        <PlayerCard
          {...{ lang, facts, onMap }}
          isMapQuiet={link?.leads === true}
          isGone={link?.isGone === true}
        >
          {friend !== undefined && book !== null && (
            <EndFriendship
              {...{ lang, name }}
              onAsk={setEnding}
              onEnd={() => book.end(friend.id)}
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
          <FriendFights
            {...{ state, lang, link }}
            className="account-note"
            isKnown={friend !== undefined}
            isAway={ending}
          />
          <ReportName key={slot} {...{ state, lang, slot }} isAway={ending} />
        </PlayerCard>
      </SheetFrame>
    </PageFrame.Provider>
  );
}
