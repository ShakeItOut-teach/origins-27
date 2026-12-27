import { FRIENDS } from "@o27/data";
import type { FriendsPageTextKey } from "@o27/data/friends-page";
import { useEffect, useId, useRef } from "react";
import { UNANSWERED } from "../game/friendBond";
import { friendsText } from "../game/friendsText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { FriendLink, FriendMove } from "../game/useFriendBond";
import { EndFriendship } from "./EndFriendship";
import { harvestsToCount } from "./FriendPlaces";
import { Voice } from "./Voice";
import "./FriendAction.css";

interface Props {
  readonly lang: Lang;
  readonly name: string;
  readonly link: FriendLink;
  readonly isQuiet: boolean;
  readonly onEnding: (asked: boolean) => void;
  readonly onEnded: () => void;
}

const MOVES = {
  ask: ["friends.ask", "friends.ask.wait"],
  accept: ["friends.accept", "friends.accept.wait"],
  refuse: ["friends.refuse", "friends.refuse.wait"],
} as const satisfies Readonly<Partial<Record<FriendMove, readonly FriendsPageTextKey[]>>>;

function holesOf(name: string, key: FriendsPageTextKey) {
  const { asksPerWindow, askDays, maxFriends } = FRIENDS;
  const n = key === "friends.ask.limit" ? asksPerWindow : harvestsToCount();
  return { name, n, days: askDays, max: maxFriends };
}

function Move(props: {
  readonly lang: Lang;
  readonly link: FriendLink;
  readonly move: FriendMove;
  readonly isQuiet: boolean;
  readonly isOff?: boolean;
  readonly noteId?: string | undefined;
}) {
  const { lang, link, move, isQuiet, isOff = false, noteId } = props;
  const isMine = link.moving === move;
  const label =
    move === "retry"
      ? isMine
        ? friendsText(lang, "friends.retry.wait")
        : translate(lang, "action.retry")
      : friendsText(lang, MOVES[move][isMine ? 1 : 0]);
  return (
    <button
      type="button"
      className={`button${isQuiet ? " button-quiet" : ""}`}
      disabled={isOff || (link.moving !== null && !isMine)}
      aria-disabled={link.moving !== null}
      aria-describedby={noteId}
      data-testid={`friend-${move}`}
      onClick={() => {
        link.move(move);
      }}
    >
      {label}
    </button>
  );
}

export function FriendAction(props: Props) {
  const { lang, name, link, isQuiet, onEnding, onEnded } = props;
  const { act, text, note, off } = link.choice;
  const noteId = useId();
  const said = useRef<HTMLParagraphElement>(null);
  const wasMoving = useRef(false);
  const isMoving = link.moving !== null;
  useEffect(() => {
    if (wasMoving.current && !isMoving && act === null)
      said.current?.focus({ preventScroll: true });
    wasMoving.current = isMoving;
  }, [isMoving, act]);
  const told = (key: FriendsPageTextKey): string => friendsText(lang, key, holesOf(name, key));
  const button = { lang, link, noteId: note === null ? undefined : noteId };
  return (
    <div className="friend-action" data-testid="friend-action">
      {text !== null && (
        <p
          ref={said}
          className={act === null ? "friend-action-said" : undefined}
          tabIndex={-1}
          data-testid="friend-action-said"
        >
          {told(text)}
        </p>
      )}
      {act === "end" && (
        <EndFriendship {...{ lang, name, onEnded }} onAsk={onEnding} onEnd={link.end} />
      )}
      {act === "retry" && <Move {...button} move="retry" isQuiet={isQuiet} />}
      {act === "ask" && <Move {...button} move="ask" isQuiet={isQuiet} isOff={off} />}
      {act === "answer" && (
        <div className="friend-answer">
          <Move {...button} move="accept" isQuiet={false} isOff={off} />
          <Move {...button} noteId={off ? undefined : button.noteId} move="refuse" isQuiet />
        </div>
      )}
      <p
        id={noteId}
        className={`friend-action-note${note === UNANSWERED ? " is-failed" : ""}`}
        role="status"
        data-testid="friend-action-note"
      >
        {note !== null && told(note)}
      </p>
      <Voice>{act === null && text !== null && !link.hasMoved && told(text)}</Voice>
    </div>
  );
}
