import { useState } from "react";
import type { AccountPanel } from "../game/accountPanels";
import type { Account } from "../game/api";
import type { Community } from "../game/community";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuardViews } from "../game/useGuardViews";
import type { GuardViews } from "../game/useGuardViews";
import type { Installer } from "../game/visit";
import { AccountLink } from "./AccountLink";
import { DeletePanel } from "./DeletePanel";
import { GoMark } from "./GoMark";
import { LegalPanel } from "./LegalPanel";
import { NotifyPanel } from "./NotifyPanel";
import { CheatPanel, FeedbackPanel, StatsPanel } from "./OnDemandViews";
import { SettingsMenu } from "./SettingsMenu";
import { SoundPanel } from "./SoundPanel";
import { UpdatesPanel } from "./UpdatesPanel";
import { ZoomPanel } from "./ZoomPanel";
import "./SettingsTab.css";

export interface SettingsProps {
  readonly account: Account | null;
  readonly community: Community | null;
  readonly installer: Installer;
  readonly lang: Lang;
  readonly tier: number;
  readonly onSwitchLang: () => void;
  readonly onWords?: () => void;
  readonly onDeleted: () => void;
}

interface Props extends SettingsProps {
  readonly panel: AccountPanel;
  readonly onPanel: (panel: AccountPanel) => void;
}

function PlainPanel({ panel, lang, tier }: Pick<Props, "panel" | "lang" | "tier">) {
  if (panel === "updates") return <UpdatesPanel lang={lang} tier={tier} />;
  if (panel === "sound") return <SoundPanel lang={lang} />;
  if (panel === "zoom") return <ZoomPanel lang={lang} />;
  if (panel === "legal") return <LegalPanel lang={lang} />;
  return null;
}

function GuardPanel(props: {
  readonly panel: AccountPanel;
  readonly guard: GuardViews;
  readonly lang: Lang;
}) {
  const { panel, lang } = props;
  const { stats, cheat, decide } = props.guard;
  if (panel === "stats" && stats !== null) return <StatsPanel stats={stats} lang={lang} />;
  if (panel !== "cheat" || cheat === null) return null;
  return (
    <CheatPanel
      view={cheat}
      lang={lang}
      onDismiss={async (id) => (await decide({ ecarter: id })) === "done"}
      onJudge={(juger) => decide({ juger })}
    />
  );
}

export function SettingsTab(props: Props) {
  const { account, community, installer, lang, tier, panel, onPanel } = props;
  const [busy, setBusy] = useState(false);
  const guard = useGuardViews(community);
  const home = panel === "home";
  const back = (): void => {
    onPanel("home");
  };
  return (
    <>
      {!home && (
        <button
          type="button"
          className="link-button menu-back"
          data-testid="menu-back"
          onClick={back}
        >
          <GoMark to="previous" />
          {translate(lang, "menu.back")}
        </button>
      )}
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
      <PlainPanel {...{ panel, lang, tier }} />
      <NotifyPanel shown={panel === "notify"} {...{ lang, tier, community }} />
      <GuardPanel {...{ panel, guard, lang }} />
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
