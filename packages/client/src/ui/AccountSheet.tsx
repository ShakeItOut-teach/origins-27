import type { TextKey } from "@o27/data";
import { useEffect, useId, useRef, useState } from "react";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel, AccountTab } from "../game/accountPanels";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ProfileTab, SettingsTab, settingsTab } from "./AccountTabs";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import type { ProfilePlay } from "./ProfileTab";
import type { SettingsProps } from "./SettingsTab";
import "./PageTabs.css";
import "./AccountSheet.css";

interface Props extends SettingsProps {
  readonly play?: ProfilePlay;
  readonly onClose: () => void;
}

const TABS: readonly (readonly [AccountTab, TextKey])[] = [
  ["profile", "account.profile"],
  ["settings", "account.settings"],
];

function Tabs(props: {
  readonly lang: Lang;
  readonly current: AccountTab;
  readonly panelId: string;
  readonly onPick: (tab: AccountTab) => void;
}) {
  const { lang, current, onPick } = props;
  return (
    <div
      className="page-tabs account-tabs"
      role="tablist"
      aria-label={translate(lang, "account.title")}
    >
      {TABS.map(([tab, name]) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={tab === current}
          aria-controls={props.panelId}
          className={`page-tab${tab === current ? " is-on" : ""}`}
          data-testid={`account-tab-${tab}`}
          onClick={() => {
            if (tab !== current) onPick(tab);
          }}
        >
          {translate(lang, name)}
        </button>
      ))}
    </div>
  );
}

export function AccountSheet({ play, onClose, ...settings }: Props) {
  const { lang } = settings;
  const titleId = useId();
  const panelId = useId();
  const body = useRef<HTMLDivElement>(null);
  const tabbed = play !== undefined;
  const [tab, setTab] = useState<AccountTab>(tabbed ? "profile" : "settings");
  const [seen, setSeen] = useState(!tabbed);
  const [panel, setPanel] = useState<AccountPanel>("home");
  useEffect(() => {
    if (tabbed) noteGesture("profileOpen");
    void settingsTab.start();
  }, [tabbed]);
  useEffect(() => {
    if (body.current !== null) body.current.scrollTop = 0;
  }, [tab, panel]);
  const pick = (next: AccountTab): void => {
    setTab(next);
    if (next === "settings") setSeen(true);
    noteGesture(next === "settings" ? "settingsOpen" : "profileOpen");
  };
  const close = { label: translate(lang, "action.close"), onClose };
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
      {tabbed && panel === "home" && (
        <Tabs lang={lang} current={tab} panelId={panelId} onPick={pick} />
      )}
      <div className="account-body" ref={body} id={panelId} role={tabbed ? "tabpanel" : undefined}>
        {play !== undefined && (
          <div className="account-page" hidden={tab !== "profile"}>
            <ProfileTab {...play} lang={lang} />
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
