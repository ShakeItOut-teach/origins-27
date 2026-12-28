import type { TextKey } from "@o27/data";
import type { AccountPanel } from "../game/accountPanels";
import { cheatWaiting } from "../game/cheat";
import type { CheatWaiting } from "../game/cheat";
import type { Community } from "../game/community";
import { namesWaiting } from "../game/reportedNames";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { openUpdates } from "../game/updates";
import type { GuardViews } from "../game/useGuardViews";
import type { Installer } from "../game/visit";
import { CountDot } from "./CountDot";
import { GoMark } from "./GoMark";
import { InstallEntry } from "./InstallEntry";
import { KeptGameEntries } from "./KeptGameEntries";
import { NotifyEntry } from "./NotifyPanel";
import { QuestTripEntry } from "./QuestTripEntry";
import { SettingsEntries } from "./SettingsEntries";
import { ZoomEntry } from "./ZoomPanel";
import "./SettingsMenu.css";

interface Props {
  readonly community: Community | null;
  readonly installer: Installer;
  readonly lang: Lang;
  readonly tier: number;
  readonly guard: Pick<GuardViews, "stats" | "cheat" | "names">;
  readonly onSwitchLang: () => void;
  readonly onWords?: (() => void) | undefined;
  readonly onPanel: (panel: AccountPanel) => void;
}

export function SettingsMenu(props: Props) {
  const { community, installer, lang, tier, guard, onSwitchLang, onWords, onPanel } = props;
  const entry = (target: AccountPanel, label: TextKey, waiting?: CheatWaiting) => (
    <button
      type="button"
      className="menu-entry"
      data-testid={`menu-${target}`}
      aria-label={waiting?.name}
      onClick={() => {
        if (target === "updates") openUpdates(onPanel);
        else onPanel(target);
      }}
    >
      {translate(lang, label)}{" "}
      <CountDot count={waiting?.count} lang={lang} testId={`menu-${target}-count`} />
      <GoMark />
    </button>
  );
  return (
    <nav className="menu" data-testid="menu">
      <SettingsEntries
        lang={lang}
        onSwitchLang={onSwitchLang}
        {...(onWords === undefined ? {} : { onWords })}
      />
      {entry("updates", "menu.updates")}
      {entry("sound", "menu.sound")}
      <QuestTripEntry lang={lang} tier={tier} />
      <ZoomEntry lang={lang} onOpen={onPanel} />
      <NotifyEntry lang={lang} tier={tier} community={community} onOpen={onPanel} />
      {community !== null && entry("feedback", "menu.feedback")}
      <KeptGameEntries lang={lang} />
      <InstallEntry
        {...{ installer, lang }}
        onHow={() => {
          onPanel("install");
        }}
      />
      {entry("legal", "menu.legal")}
      {guard.stats !== null && entry("stats", "menu.stats")}
      {guard.cheat !== null && entry("cheat", "menu.cheat", cheatWaiting(guard.cheat, lang))}
      {guard.names !== null && entry("names", "menu.names", namesWaiting(guard.names, lang))}
      {community !== null && entry("delete", "menu.delete")}
    </nav>
  );
}
