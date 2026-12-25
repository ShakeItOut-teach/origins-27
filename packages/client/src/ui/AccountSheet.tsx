import { useEffect, useId, useRef, useState } from "react";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel, AccountTab } from "../game/accountPanels";
import { settingsTab } from "../game/accountTabParts";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import { ProfileTab, SettingsTab } from "./AccountTabs";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { PageTabs } from "./PageTabs";
import type { ProfilePlay } from "./PortraitCompose";
import type { SettingsProps } from "./SettingsTab";
import "./AccountSheet.css";

interface Props extends SettingsProps {
  readonly play: ProfilePlay | null;
  readonly onClose: () => void;
}

const TABS = ["profile", "settings"] as const satisfies readonly AccountTab[];

export function AccountSheet({ play, onClose, ...settings }: Props) {
  const { lang } = settings;
  const titleId = useId();
  const panelId = useId();
  const body = useRef<HTMLDivElement>(null);
  const tabbed = play !== null;
  const [tab, setTab] = useState<AccountTab>(tabbed ? "profile" : "settings");
  const [seen, setSeen] = useState(!tabbed);
  const [panel, setPanel] = useState<AccountPanel>("home");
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
    noteGesture(next === "settings" ? "settingsOpen" : "profileOpen");
  };
  const tabs = TABS.map((id) => ({
    id,
    name: translate(lang, `account.${id}`),
    testId: `account-tab-${id}`,
  }));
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
        {seen && (
          <div className="account-page" hidden={tab !== "settings"}>
            <SettingsTab {...settings} panel={panel} onPanel={setPanel} />
          </div>
        )}
      </div>
    </Dialog>
  );
}
