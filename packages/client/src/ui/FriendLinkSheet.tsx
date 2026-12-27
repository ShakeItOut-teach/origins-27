import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { faceLook } from "../game/friendCard";
import { placeHost } from "../game/friendHost";
import type { HostPlace } from "../game/friendHost";
import type { AskFriends } from "../game/friendsBook";
import { SOMEONE, friendsText } from "../game/friendsText";
import { noteGesture } from "../game/gestures";
import { useAnnounce } from "../game/screenBusy";
import type { GameStore } from "../game/store";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useSettled } from "../game/useSettled";
import { Dialog } from "./Dialog";
import { NoteHead } from "./NoteHead";
import { PlayerFace } from "./PlayerFace";
import { PlayerSheet } from "./PlayerSheet";

const GESTURES = { here: "friendLinkSheet", otherOcean: "friendLinkOtherOcean" } as const;

function LinkNote(props: {
  readonly lang: Lang;
  readonly title: string;
  readonly text: string;
  readonly testId: string;
  readonly face?: ReactNode;
  readonly onClose: () => void;
  readonly children?: ReactNode;
}) {
  const { lang, title, text, testId, face } = props;
  const ready = useSettled(testId);
  const label = translate(lang, "action.close");
  const onClose = (): void => {
    if (ready()) props.onClose();
  };
  return (
    <Dialog
      {...{ testId, veilClassName: "veil", className: "note", described: true }}
      close={{ label, onClose }}
    >
      {(titleId, textId) => (
        <>
          <NoteHead closeLabel={label} onClose={onClose}>
            <h2 id={titleId}>{title}</h2>
          </NoteHead>
          {face}
          <p id={textId}>{text}</p>
          {props.children}
        </>
      )}
    </Dialog>
  );
}

function LinkSheet(props: {
  readonly lang: Lang;
  readonly store: GameStore;
  readonly place: Exclude<HostPlace, { kind: "silent" }>;
  readonly isAsking: boolean;
  readonly onRetry: () => void;
  readonly onClose: () => void;
}) {
  const { lang, store, place, isAsking, onRetry, onClose } = props;
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [phase] = useAnnounce("due");
  const isShown = phase === "shown";
  const { kind } = place;
  useEffect(() => {
    if (isShown && kind !== "lost") noteGesture(GESTURES[kind]);
  }, [isShown, kind]);
  if (!isShown) return null;
  if (place.kind === "here") {
    const toldName = place.name ?? translate(lang, SOMEONE);
    return <PlayerSheet {...{ state, lang, toldName, onClose }} slot={place.slot} />;
  }
  if (place.kind === "otherOcean")
    return (
      <LinkNote
        {...{ lang, onClose, testId: "friend-link-other" }}
        title={place.host.name ?? translate(lang, SOMEONE)}
        text={friendsText(lang, "friends.link.otherOcean")}
        face={
          <span className="player-face" aria-hidden="true">
            <PlayerFace look={faceLook(place.host, 0)} size="big" />
          </span>
        }
      />
    );
  return (
    <LinkNote
      {...{ lang, onClose, testId: "friend-link-lost" }}
      title={friendsText(lang, "friends.link.lost")}
      text={friendsText(lang, "friends.end.failed")}
    >
      <button
        type="button"
        className="button"
        aria-disabled={isAsking}
        data-testid="friend-link-retry"
        data-enter=""
        onClick={onRetry}
      >
        {isAsking ? friendsText(lang, "friends.retry.wait") : translate(lang, "action.retry")}
      </button>
    </LinkNote>
  );
}

export function FriendLinkSheet(props: {
  readonly lang: Lang;
  readonly store: GameStore;
  readonly ask: AskFriends;
  readonly code: string;
  readonly onDone: () => void;
}) {
  const { lang, store, ask, code, onDone } = props;
  const [place, setPlace] = useState<HostPlace | null>(null);
  const [asked, setAsked] = useState(1);
  const [heard, setHeard] = useState(0);
  const isAsking = heard < asked;
  useEffect(() => {
    let alive = true;
    void placeHost(ask, code).then((found) => {
      if (!alive) return;
      setPlace(found);
      setHeard(asked);
    });
    return () => {
      alive = false;
    };
  }, [ask, code, asked]);
  const isSilent = place?.kind === "silent";
  useEffect(() => {
    if (isSilent) onDone();
  }, [isSilent, onDone]);
  if (place === null || place.kind === "silent") return null;
  return (
    <LinkSheet
      {...{ lang, store, place, isAsking }}
      onClose={onDone}
      onRetry={() => {
        if (!isAsking) setAsked(asked + 1);
      }}
    />
  );
}
