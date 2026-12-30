import { FRIENDS } from "@o27/data";
import type {
  FriendRead,
  FriendRequestRead,
  FriendsPageRead,
  FriendsPageTextKey,
} from "@o27/data/friends-page";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { friendFacts } from "../game/friendCard";
import { freshNews } from "../game/friendNews";
import type { FriendScene } from "../game/friendTake";
import type { FriendsBook, FriendsView } from "../game/friendsBook";
import { useUnnamed } from "../game/nameVeil";
import { SOMEONE, friendsText } from "../game/friendsText";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { organismName } from "../game/organismName";
import { ownLook } from "../game/playerLook";
import type { GameStore } from "../game/store";
import { waitingLabel } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useFriendTake } from "../game/useFriendTake";
import type { TakeNote } from "../game/useFriendTake";
import { useFriendBond } from "../game/useFriendBond";
import { useReveal } from "../game/useReveal";
import { BackLink } from "./BackLink";
import { EndFriendship } from "./EndFriendship";
import { FriendAction } from "./FriendAction";
import { FriendList } from "./FriendList";
import { FriendPlaces } from "./FriendPlaces";
import { FriendQr } from "./FriendQr";
import { FriendRequests } from "./FriendRequests";
import { FriendShare } from "./FriendShare";
import { GoMark } from "./GoMark";
import { FriendFights } from "./FriendFights";
import { PlayerCard, PlayerSpecies } from "./PlayerCard";
import { ReportName } from "./ReportName";
import { WaitBadge } from "./WaitBadge";
import "./FriendsTab.css";

export interface FriendsPlay {
  readonly store: Pick<
    GameStore,
    | "subscribe"
    | "getState"
    | "send"
    | "takeFriendChests"
    | "getFriendTaking"
    | "getFriendChests"
    | "getFriendRequests"
    | "getSeenRequests"
    | "friendRequestSeen"
  >;
}

interface Props extends FriendsPlay {
  readonly lang: Lang;
  readonly hidden: boolean;
  readonly book: FriendsBook | null;
  readonly onScene: (scene: FriendScene) => void;
  readonly onLeave: () => void;
}

type View =
  | { readonly kind: "places" | "qr" | "list" | "requests" }
  | {
      readonly kind: "friend";
      readonly friend: FriendRead | FriendRequestRead;
      readonly from: "places" | "list" | "requests";
    };

const PLACES: View = { kind: "places" };
const NOWHERE = -1;

const TAKE_NOTES = {
  stored: "friends.stored",
  refused: "friends.take.refused",
  unanswered: "friends.take.unanswered",
} as const satisfies Readonly<Record<TakeNote, FriendsPageTextKey>>;

function Told(props: { readonly lang: Lang; readonly text: string; readonly retry?: () => void }) {
  const { lang, text, retry } = props;
  return (
    <div className="friends-told" role={retry === undefined ? "status" : "alert"}>
      <p>{text}</p>
      {retry !== undefined && (
        <button type="button" className="button" data-testid="friends-retry" onClick={retry}>
          {translate(lang, "action.retry")}
        </button>
      )}
    </div>
  );
}

function AllFriends(props: {
  readonly lang: Lang;
  readonly page: FriendsPageRead;
  readonly onOpen: () => void;
}) {
  const { lang, page, onOpen } = props;
  if (page.friends.length + page.news.length === 0) return null;
  const waiting = { count: freshNews(page), tone: "alert" } as const;
  const all = friendsText(lang, "friends.all");
  const total = `${String(page.friends.length)}/${String(FRIENDS.maxFriends)}`;
  return (
    <button
      type="button"
      className="link-button friends-all"
      aria-label={waitingLabel(lang, `${all} ${total}`, waiting)}
      data-testid="friends-all"
      onClick={onOpen}
    >
      <span>
        {all} <span className="friends-number">{total}</span>
      </span>
      <GoMark />
      <WaitBadge waiting={waiting} on="page" />
    </button>
  );
}

function FriendView(
  props: Props & {
    readonly friend: FriendRead | FriendRequestRead;
    readonly onEnded: () => void;
  },
) {
  const { lang, store, book, onLeave, onEnded } = props;
  const friend = useUnnamed(props.friend);
  const [asked, setAsked] = useState(false);
  const isKnown = "id" in friend;
  const link = useFriendBond({
    state: store.getState(),
    slot: friend.slot ?? NOWHERE,
    isNamed: !isKnown,
    book: isKnown ? null : book,
    onSeen: store.friendRequestSeen,
  });
  const facts = friendFacts(store.getState(), friend);
  const name = organismName(lang, facts.name ?? translate(lang, SOMEONE));
  const { place } = facts;
  const { slot } = friend;
  const onMap =
    place === null || slot === undefined || asked
      ? null
      : (): void => {
          noteGesture("playerMap");
          requestMapFocus({ x: place.x, y: place.y }, `o:${String(slot)}`);
          onLeave();
        };
  return (
    <>
      <div className="friends-who">
        <h3 className="friends-name">{name}</h3>
        <PlayerSpecies species={facts.species} />
      </div>
      <PlayerCard
        {...{ lang, facts, onMap }}
        isMapQuiet={link?.leads === true}
        isGone={link?.isGone === true}
      >
        {book !== null && isKnown && (
          <EndFriendship
            {...{ lang, name, onEnded }}
            onAsk={setAsked}
            onEnd={() => book.end(friend.id)}
          />
        )}
        {link !== null && (
          <FriendAction
            {...{ lang, name, link, onEnded }}
            isQuiet={place !== null}
            onEnding={setAsked}
          />
        )}
        <FriendFights
          {...{ lang, link, isKnown }}
          state={store.getState()}
          className="account-note"
          isAway={asked}
        />
        {slot !== undefined && (
          <ReportName key={slot} {...{ lang, slot }} state={store.getState()} isAway={asked} />
        )}
      </PlayerCard>
    </>
  );
}

function Page(props: Props & { readonly page: FriendsPageRead }) {
  const { lang, store, book, page } = props;
  const [view, setView] = useState<View>(PLACES);
  const { taking, note, take } = useFriendTake(props);
  const seen = useSyncExternalStore(store.subscribe, store.getSeenRequests, store.getSeenRequests);
  const [isAsking, setAsking] = useState(false);
  const retry = (): void => {
    if (isAsking || book === null) return;
    setAsking(true);
    void book.open().then(() => {
      setAsking(false);
    });
  };
  const noted = useReveal<HTMLParagraphElement>(note !== null);
  const root = useRef<HTMLDivElement>(null);
  const openers = useRef<Readonly<Partial<Record<View["kind"], string | null>>> | null>(null);
  const go = (next: View): void => {
    const opener = document.activeElement?.getAttribute("data-testid") ?? null;
    openers.current = {
      ...(view.kind === "places" ? {} : openers.current),
      [view.kind]: opener,
    };
    setView(next);
  };
  useEffect(() => {
    if (openers.current === null) return;
    for (const to of [openers.current[view.kind], "friends-back"]) {
      const found = to && root.current?.querySelector<HTMLElement>(`[data-testid="${to}"]`);
      if (!found) continue;
      found.focus();
      return;
    }
  }, [view]);
  const openFriend = (from: "places" | "list") => (friend: FriendRead) => {
    noteGesture("friendSheet");
    go({ kind: "friend", friend, from });
  };
  const requests = (from: "places" | "requests", onAll?: () => void) => (
    <FriendRequests
      {...{ lang, requests: page.requests, seen, isAsking, onAll }}
      onRequest={(friend) => {
        noteGesture("friendRequestSheet");
        go({ kind: "friend", friend, from });
      }}
      onRetry={retry}
    />
  );
  if (view.kind === "places") {
    return (
      <div className="friends" ref={root} data-testid="friends">
        {requests("places", () => {
          go({ kind: "requests" });
        })}
        <FriendPlaces {...{ lang, page, taking }} onTake={take} onFriend={openFriend("places")} />
        <FriendShare
          lang={lang}
          code={page.code}
          onQr={() => {
            noteGesture("friendQrOpen");
            go({ kind: "qr" });
          }}
        />
        <AllFriends
          {...{ lang, page }}
          onOpen={() => {
            noteGesture("friendListOpen");
            go({ kind: "list" });
          }}
        />
        {note !== null && (
          <p
            ref={noted}
            className="friends-stored"
            role={note === "stored" ? "status" : "alert"}
            data-testid={`friends-${note}`}
          >
            {friendsText(lang, TAKE_NOTES[note], {
              organelle: translate(lang, "organelle.symbiosome.name"),
            })}
          </p>
        )}
      </div>
    );
  }
  const back = (): void => {
    const isDone = view.kind === "friend" && view.from === "requests" && !page.requests?.length;
    setView(view.kind === "friend" && !isDone ? { kind: view.from } : PLACES);
  };
  return (
    <div className="friends" ref={root} data-testid={`friends-${view.kind}`}>
      <BackLink lang={lang} testId="friends-back" onBack={back} />
      {view.kind === "qr" && (
        <FriendQr lang={lang} code={page.code} look={ownLook(store.getState())} />
      )}
      {view.kind === "list" && (
        <FriendList {...{ lang, page }} onNews={book?.newsShown} onFriend={openFriend("list")} />
      )}
      {view.kind === "requests" && requests("requests")}
      {view.kind === "friend" && <FriendView {...props} friend={view.friend} onEnded={back} />}
    </div>
  );
}

const NOTHING_YET: FriendsView = { status: "waiting" };
const OFFLINE = (): FriendsView => NOTHING_YET;
const NEVER: FriendsBook["subscribe"] = () => () => undefined;

export function FriendsTab(props: Props) {
  const { lang, hidden, book } = props;
  const heard = useSyncExternalStore(
    book?.subscribe ?? NEVER,
    book?.read ?? OFFLINE,
    book?.read ?? OFFLINE,
  );
  const view = useUnnamed(heard);
  useLayoutEffect(() => {
    if (!hidden) book?.visit();
  }, [book, hidden]);
  if (hidden) return null;
  if (book === null) return <Told lang={lang} text={friendsText(lang, "friends.offline")} />;
  if (view.status === "waiting")
    return <Told lang={lang} text={friendsText(lang, "friends.taking")} />;
  if (view.status === "failed")
    return (
      <Told lang={lang} text={friendsText(lang, "friends.failed")} retry={() => void book.open()} />
    );
  return <Page {...props} page={view.page} />;
}
