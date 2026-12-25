import type { TextKey } from "@o27/data";
import { useId, useState } from "react";
import { PANEL_TITLE } from "../game/accountPanels";
import type { AccountPanel } from "../game/accountPanels";
import type { Account } from "../game/api";
import type { Community } from "../game/community";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuardViews } from "../game/useGuardViews";
import type { Installer } from "../game/visit";
import { AccountLink } from "./AccountLink";
import { DeletePanel } from "./DeletePanel";
import { Dialog } from "./Dialog";
import { LegalPanel } from "./LegalPanel";
import { NotifyPanel } from "./NotifyPanel";
import { SettingsMenu } from "./SettingsMenu";
import { SoundPanel } from "./SoundPanel";
import { UpdatesPanel } from "./UpdatesPanel";
import { ZoomPanel } from "./ZoomPanel";
import { CheatPanel, FeedbackPanel, StatsPanel } from "./OnDemandViews";
import { GlyphClose } from "./GlyphClose";
import { GoMark } from "./GoMark";
import "./AccountSheet.css";

interface Props {
  /** Absent quand le jeu tourne sans serveur : il ne reste alors que l'installation et les règles. */
  readonly account: Account | null;
  readonly community: Community | null;
  readonly installer: Installer;
  readonly lang: Lang;
  /** Le palier du joueur : il dit quelles notifications existent déjà (QV-20). */
  readonly tier: number;
  readonly onClose: () => void;
  /** Passe le jeu dans l'autre langue. */
  readonly onSwitchLang: () => void;
  /** Ferme la fiche et ouvre « Les mots du jeu » ; absent quand la saison est close. */
  readonly onWords?: () => void;
  /** Le compte vient d'être supprimé : l'appareil doit tout oublier et repartir de zéro. */
  readonly onDeleted: () => void;
}

/** Les écrans qui n'ont besoin que de la langue et du palier : les nouveautés, le son, le zoom, les règles. */
function PlainPanel(props: {
  readonly panel: AccountPanel;
  readonly lang: Lang;
  readonly tier: number;
}) {
  const { panel, lang, tier } = props;
  if (panel === "updates") return <UpdatesPanel lang={lang} tier={tier} />;
  if (panel === "sound") return <SoundPanel lang={lang} />;
  if (panel === "zoom") return <ZoomPanel lang={lang} />;
  if (panel === "legal") return <LegalPanel lang={lang} />;
  return null;
}

/**
 * La fiche « Ma partie » : retrouver sa partie par e-mail, la langue et les mots du jeu, puis
 * tout ce qui entoure le jeu.
 * Donner son avis, installer le jeu, lire les règles, supprimer son compte ; et pour un
 * gardien, les statistiques et la triche. Une chose à la fois : chaque entrée ouvre son propre
 * écran. Le lien par e-mail et la suppression restent montés hors de leur écran : ce qu'on y a
 * tapé ou appris survit à un aller-retour.
 */
export function AccountSheet(props: Props) {
  const { account, community, installer, lang, tier, onClose, onDeleted, onSwitchLang, onWords } =
    props;
  const t = (key: TextKey): string => translate(lang, key);
  const titleId = useId();
  const [panel, setPanel] = useState<AccountPanel>("home");
  const [busy, setBusy] = useState(false);
  const { stats, cheat, decide } = useGuardViews(community);

  return (
    <Dialog
      veilClassName="veil veil-bottom"
      className="sheet sheet-tall"
      testId="account"
      titleId={titleId}
      close={{ label: t("action.close"), onClose }}
    >
      <div className="sheet-head sheet-head-plain">
        <div>
          <h2 id={titleId}>{t(PANEL_TITLE[panel])}</h2>
        </div>
        <GlyphClose label={t("action.close")} onClose={onClose} />
      </div>

      {panel !== "home" && (
        <button
          type="button"
          className="link-button menu-back"
          data-testid="menu-back"
          onClick={() => {
            setPanel("home");
          }}
        >
          <GoMark to="previous" />
          {t("menu.back")}
        </button>
      )}

      <AccountLink
        account={account}
        lang={lang}
        shown={panel === "home"}
        busy={busy}
        onBusy={setBusy}
      />

      {panel === "home" && (
        <SettingsMenu
          {...{ community, installer, lang, tier, onSwitchLang, onWords }}
          guard={{ stats, cheat }}
          onPanel={setPanel}
        />
      )}

      {panel === "feedback" && community !== null && (
        <FeedbackPanel community={community} lang={lang} />
      )}
      <PlainPanel panel={panel} lang={lang} tier={tier} />
      <NotifyPanel shown={panel === "notify"} lang={lang} tier={tier} community={community} />
      {panel === "stats" && stats !== null && <StatsPanel stats={stats} lang={lang} />}
      {panel === "cheat" && cheat !== null && (
        <CheatPanel
          view={cheat}
          lang={lang}
          onDismiss={async (id) => (await decide({ ecarter: id })) === "done"}
          onJudge={(juger) => decide({ juger })}
        />
      )}
      <DeletePanel
        community={community}
        lang={lang}
        shown={panel === "delete"}
        busy={busy}
        onBusy={setBusy}
        onCancel={() => {
          setPanel("home");
        }}
        onDeleted={onDeleted}
      />
    </Dialog>
  );
}
