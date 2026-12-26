import { FRIENDS } from "@o27/data";
import type { FriendRead, FriendsPageRead } from "@o27/data/friends-page";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { friendFacts } from "../game/friendCard";
import { freshNews } from "../game/friendNews";
import { openFriendChests } from "../game/friendTake";
import type { FriendScene } from "../game/friendTake";
import type { FriendsBook, FriendsView } from "../game/friendsBook";
import { SOMEONE, friendsText } from "../game/friendsText";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { ownLook } from "../game/playerLook";
import type { GameStore } from "../game/store";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { EndFriendship } from "./EndFriendship";
import { FriendList } from "./FriendList";
import { FriendPlaces } from "./FriendPlaces";
import { FriendQr } from "./FriendQr";
import { FriendShare } from "./FriendShare";
import { GoMark } from "./GoMark";
import { PlayerCard } from "./PlayerCard";
import { WaitBadge } from "./WaitBadge";
import "./FriendsTab.css";

export interface FriendsPlay {
  readonly store: Pick<
    GameStore,
    "subscribe" | "getState" | "send" | "takeFriendChests" | "getFriendChests"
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
  | { readonly kind: "places" | "qr" | "list" }
  | { readonly kind: "friend"; readonly friend: FriendRead; readonly from: "places" | "list" };

const PLACES: View = { kind: "places" };

function useTake({ store, book, onScene }: Pick<Props, "store" | "book" | "onScene">) {
  const [taking, setTaking] = useState(false);
  const [stored, setStored] = useState(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const take = (count: number): void => {
    setTaking(true);
    setStored(false);
    void store.takeFriendChests().then((taken) => {
      if (!here.current) return;
      setTaking(false);
      const scene = taken ? openFriendChests(store, count) : null;
      if (scene !== null) onScene(scene);
      else setStored(taken);
      void book?.open();
    });
  };
  return { taking, stored, take };
}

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
  const fresh = freshNews(page);
  return (
    <button
      type="button"
      className="link-button friends-all"
      data-testid="friends-all"
      onClick={onOpen}
    >
      {friendsText(lang, "friends.all")}{" "}
      {`${String(page.friends.length)}/${String(FRIENDS.maxFriends)}`}
      <GoMark />
      <WaitBadge waiting={{ count: fresh, tone: "reward" }} on="page" />
    </button>
  );
}

function FriendView(
  props: Props & {
    readonly friend: FriendRead;
    readonly onEnded: () => void;
  },
) {
  const { lang, store, book, friend, onLeave, onEnded } = props;
  const [asked, setAsked] = useState(false);
  const facts = friendFacts(store.getState(), friend);
  const name = facts.name ?? translate(lang, SOMEONE);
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
      <h3 className="friends-name">{name}</h3>
      <PlayerCard {...{ lang, facts, onMap }}>
        {book !== null && (
          <EndFriendship
            {...{ lang, name, onEnded }}
            onAsk={setAsked}
            onEnd={() => book.end(friend.id)}
          />
        )}
      </PlayerCard>
    </>
  );
}

function Back({ lang, onBack }: { readonly lang: Lang; readonly onBack: () => void }) {
  return (
    <button
      type="button"
      className="link-button friends-back"
      data-testid="friends-back"
      onClick={onBack}
    >
      <GoMark to="previous" />
      {friendsText(lang, "friends.back")}
    </button>
  );
}

function Page(props: Props & { readonly page: FriendsPageRead }) {
  const { lang, store, book, page } = props;
  const [view, setView] = useState<View>(PLACES);
  const { taking, stored, take } = useTake(props);
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<string | null>(null);
  const go = (next: View): void => {
    if (view.kind === "places") {
      opener.current = document.activeElement?.getAttribute("data-testid") ?? null;
    }
    setView(next);
  };
  useEffect(() => {
    if (opener.current === null) return;
    const to = view.kind === "places" ? opener.current : "friends-back";
    root.current?.querySelector<HTMLElement>(`[data-testid="${to}"]`)?.focus();
  }, [view]);
  const openFriend = (from: "places" | "list") => (friend: FriendRead) => {
    noteGesture("friendSheet");
    go({ kind: "friend", friend, from });
  };
  if (view.kind === "places") {
    return (
      <div className="friends" ref={root} data-testid="friends">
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
        {stored && (
          <p className="friends-stored" role="status" data-testid="friends-stored">
            {friendsText(lang, "friends.stored", {
              organelle: translate(lang, "organelle.symbiosome.name"),
            })}
          </p>
        )}
      </div>
    );
  }
  const back = (): void => {
    setView(view.kind === "friend" && view.from === "list" ? { kind: "list" } : PLACES);
  };
  return (
    <div className="friends" ref={root} data-testid={`friends-${view.kind}`}>
      <Back lang={lang} onBack={back} />
      {view.kind === "qr" && (
        <FriendQr lang={lang} code={page.code} look={ownLook(store.getState())} />
      )}
      {view.kind === "list" && (
        <FriendList {...{ lang, page }} onNews={book?.newsShown} onFriend={openFriend("list")} />
      )}
      {view.kind === "friend" && <FriendView {...props} friend={view.friend} onEnded={back} />}
    </div>
  );
}

const NOTHING_YET: FriendsView = { status: "waiting" };
const OFFLINE = (): FriendsView => NOTHING_YET;
const NEVER: FriendsBook["subscribe"] = () => () => undefined;

export function FriendsTab(props: Props) {
  const { lang, hidden, book } = props;
  const view = useSyncExternalStore(
    book?.subscribe ?? NEVER,
    book?.read ?? OFFLINE,
    book?.read ?? OFFLINE,
  );
  useEffect(() => {
    if (!hidden) void book?.open();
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
