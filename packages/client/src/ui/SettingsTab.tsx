import { useState } from "react";
import type { AccountPanel } from "../game/accountPanels";
import type { Account } from "../game/api";
import type { Community } from "../game/community";
import type { Lang } from "../game/text";
import { useGuardViews } from "../game/useGuardViews";
import type { Installer } from "../game/visit";
import { AccountLink } from "./AccountLink";
import { BackLink } from "./BackLink";
import { DeletePanel } from "./DeletePanel";
import { LegalPanel } from "./LegalPanel";
import { NotifyPanel } from "./NotifyPanel";
import { CheatPanel, FeedbackPanel, NamesPanel, PassageInstall, StatsPanel } from "./OnDemandViews";
import { SettingsMenu } from "./SettingsMenu";
import { SoundPanel } from "./SoundPanel";
import { UpdatesPanel } from "./UpdatesPanel";
import { ZoomPanel } from "./ZoomPanel";

export interface SettingsProps {
  readonly account: Account | null;
  readonly community: Community | null;
  readonly installer: Installer;
  readonly lang: Lang;
  readonly tier: number;
  readonly troopRank: number;
  readonly onSwitchLang: () => void;
  readonly onWords?: () => void;
  readonly onDeleted: () => void;
}

interface Props extends SettingsProps {
  readonly panel: AccountPanel;
  readonly onPanel: (panel: AccountPanel) => void;
}

function plainPanel(props: Pick<Props, "panel" | "lang" | "tier" | "troopRank">) {
  const { panel, lang, tier, troopRank } = props;
  if (panel === "updates") return <UpdatesPanel {...{ lang, tier, troopRank }} />;
  if (panel === "sound") return <SoundPanel lang={lang} />;
  if (panel === "zoom") return <ZoomPanel lang={lang} />;
  if (panel === "legal") return <LegalPanel lang={lang} />;
  return null;
}

export function SettingsTab(props: Props) {
  const { account, community, installer, lang, tier, troopRank, panel, onPanel } = props;
  const [busy, setBusy] = useState(false);
  const guard = useGuardViews(community);
  const { stats, cheat, names, decide, decideName, readNames } = guard;
  const home = panel === "home";
  const back = (): void => {
    onPanel("home");
  };
  return (
    <>
      {!home && <BackLink lang={lang} testId="menu-back" onBack={back} />}
      <AccountLink {...{ account, lang, busy }} shown={home} onBusy={setBusy} />
      {home && (
        <SettingsMenu
          {...{ community, installer, lang, tier, guard, onPanel }}
          onSwitchLang={props.onSwitchLang}
          onWords={props.onWords}
        />
      )}
      {panel === "feedback" && community !== null && (
        <FeedbackPanel community={community} lang={lang} />
      )}
      {plainPanel({ panel, lang, tier, troopRank })}
      {panel === "install" && installer.passage !== null && (
        <PassageInstall lang={lang} door={installer.passage} />
      )}
      <NotifyPanel shown={panel === "notify"} {...{ lang, tier, community }} />
      {panel === "stats" && stats !== null && <StatsPanel {...{ stats, community, lang }} />}
      {panel === "cheat" && cheat !== null && (
        <CheatPanel
          view={cheat}
          lang={lang}
          onDismiss={async (id) => (await decide({ ecarter: id })) === "done"}
          onJudge={(juger) => decide({ juger })}
        />
      )}
      {panel === "names" && names !== null && (
        <NamesPanel view={names} lang={lang} onDecide={decideName} onRetry={readNames} />
      )}
      <DeletePanel
        {...{ community, lang, busy }}
        shown={panel === "delete"}
        onBusy={setBusy}
        onCancel={back}
        onDeleted={props.onDeleted}
      />
    </>
  );
}
