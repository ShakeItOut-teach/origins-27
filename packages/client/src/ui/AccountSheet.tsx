import type { Gesture } from "@o27/data";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel, AccountTab } from "../game/accountPanels";
import { settingsTab } from "../game/accountTabParts";
import { openFriendChests } from "../game/friendTake";
import type { FriendScene } from "../game/friendTake";
import { sharedFriendsBook } from "../game/friendsBook";
import { capsuleOpening } from "../game/friendsTabParts";
import { noteGesture } from "../game/gestures";
import type { GameStore } from "../game/store";
import { translate } from "../game/text";
import { isVisible } from "../game/unlock";
import { FriendOpening, FriendsTab, ProfileTab, SettingsTab } from "./AccountTabs";
import { Dialog } from "./Dialog";
import type { FriendsPlay } from "./FriendsTab";
import { GlyphClose } from "./GlyphClose";
import { PageTabs } from "./PageTabs";
import type { ProfilePlay } from "./PortraitCompose";
import type { SettingsProps } from "./SettingsTab";
import "./AccountSheet.css";

interface Props extends SettingsProps {
  readonly play: (ProfilePlay & FriendsPlay) | null;
  readonly onClose: () => void;
}

const TABS = ["profile", "friends", "settings"] as const satisfies readonly AccountTab[];
const OPENED = {
  profile: "profileOpen",
  friends: "friendsOpen",
  settings: "settingsOpen",
} as const satisfies Readonly<Record<AccountTab, Gesture>>;

const NEVER = () => () => undefined;
const NONE = (): number => 0;

function useFriendChests(store: Pick<GameStore, "subscribe" | "getFriendChests"> | undefined) {
  const read = store?.getFriendChests ?? NONE;
  return useSyncExternalStore(store?.subscribe ?? NEVER, read, read);
}

export function AccountSheet({ play, onClose, ...settings }: Props) {
  const { lang, tier, community } = settings;
  const titleId = useId();
  const panelId = useId();
  const body = useRef<HTMLDivElement>(null);
  const tabbed = play !== null;
  const [tab, setTab] = useState<AccountTab>(tabbed ? "profile" : "settings");
  const [seen, setSeen] = useState(!tabbed);
  const [panel, setPanel] = useState<AccountPanel>("home");
  const [scene, setScene] = useState<FriendScene | null>(null);
  const [book] = useState(() =>
    community === null || play === null
      ? null
      : sharedFriendsBook(community.friends, play.store.friendPageAsked),
  );
  const chests = useFriendChests(play?.store);
  const inTabs = tabbed && panel === "home";
  useEffect(() => {
    if (tabbed) noteGesture("profileOpen");
    void settingsTab.start();
  }, [tabbed]);
  useEffect(() => {
    if (body.current !== null) body.current.scrollTop = 0;
  }, [tab, panel]);
  const pick = (next: AccountTab): void => {
    if (next === tab) return;
    setTab(next);
    if (next === "settings") setSeen(true);
    if (next === "friends") void capsuleOpening.start();
    noteGesture(OPENED[next]);
  };
  const tabs = TABS.filter((id) => id !== "friends" || isVisible("friends", tier)).map((id) => ({
    id,
    name: translate(lang, `account.${id}`),
    testId: `account-tab-${id}`,
    waiting: id === "friends" ? ({ count: chests, tone: "reward" } as const) : undefined,
  }));
  const close = { label: translate(lang, "action.close"), onClose };
  if (scene !== null && play !== null)
    return (
      <FriendOpening
        key={scene.left}
        {...{ lang, reveals: scene.reveals }}
        onClose={() => {
          setScene(openFriendChests(play.store, scene.left));
        }}
      />
    );
  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className={`sheet account-sheet${tabbed ? " is-tabbed" : ""}`}
      testId="account"
      titleId={titleId}
      close={close}
    >
      <div className="sheet-head sheet-head-plain">
        <h2 id={titleId}>{translate(lang, PANEL_TITLE[panel])}</h2>
        <GlyphClose {...close} />
      </div>
      {inTabs && (
        <PageTabs
          {...{ lang, tabs }}
          label={translate(lang, "account.title")}
          current={tab}
          onPick={pick}
          sheetPanel={panelId}
        />
      )}
      <div
        className="account-body"
        ref={body}
        id={panelId}
        role={inTabs ? "tabpanel" : undefined}
        aria-label={inTabs ? translate(lang, `account.${tab}`) : undefined}
      >
        {play !== null && (
          <div className="account-page" hidden={tab !== "profile"}>
            <ProfileTab
              {...{ lang, store: play.store }}
              hidden={tab !== "profile"}
              onGo={(to, rubric) => {
                onClose();
                play.onGo(to, rubric);
              }}
            />
          </div>
        )}
        {play !== null && tab === "friends" && (
          <div className="account-page">
            <FriendsTab
              {...{ lang, book, store: play.store }}
              hidden={false}
              onScene={setScene}
              onLeave={onClose}
            />
          </div>
        )}
        {seen && (
          <div className="account-page" hidden={tab !== "settings"}>
            <SettingsTab {...settings} panel={panel} onPanel={setPanel} />
          </div>
        )}
      </div>
    </Dialog>
  );
}
