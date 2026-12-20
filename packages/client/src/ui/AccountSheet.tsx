import type { CheatViewRead, TextKey } from "@o27/data";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Account } from "../game/api";
import { cheatOutcome, cheatViewOf, cheatWaiting } from "../game/cheat";
import type { CheatOutcome, CheatRequest, CheatWaiting } from "../game/cheat";
import type { Community, GameStats } from "../game/community";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { openUpdates } from "../game/updates";
import type { InstallMode, Installer } from "../game/visit";
import { AccountLink } from "./AccountLink";
import { CountDot } from "./CountDot";
import { DeletePanel } from "./DeletePanel";
import { FeedbackPanel } from "./FeedbackPanel";
import { LegalPanel } from "./LegalPanel";
import { NotifyEntry, NotifyPanel } from "./NotifyPanel";
import { SettingsEntries } from "./SettingsEntries";
import { SoundPanel } from "./SoundPanel";
import { UpdatesPanel } from "./UpdatesPanel";
import { ZoomEntry, ZoomPanel } from "./ZoomPanel";
import { CheatPanel, StatsPanel } from "./OnDemandViews";
import { GlyphClose } from "./GlyphClose";
import { GoMark } from "./GoMark";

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

type Panel =
  | "home"
  | "updates"
  | "sound"
  | "zoom"
  | "notify"
  | "feedback"
  | "legal"
  | "stats"
  | "cheat"
  | "delete";

const PANEL_TITLE: Readonly<Record<Panel, TextKey>> = {
  home: "account.title",
  updates: "menu.updates",
  sound: "menu.sound",
  zoom: "menu.zoom",
  notify: "menu.notify",
  feedback: "feedback.title",
  legal: "menu.legal",
  stats: "menu.stats",
  cheat: "menu.cheat",
  delete: "menu.delete",
};

/** Les écrans qui n'ont besoin que de la langue et du palier : les nouveautés, le son, le zoom, les règles. */
function PlainPanel(props: { readonly panel: Panel; readonly lang: Lang; readonly tier: number }) {
  const { panel, lang, tier } = props;
  if (panel === "updates") return <UpdatesPanel lang={lang} tier={tier} />;
  if (panel === "sound") return <SoundPanel lang={lang} />;
  if (panel === "zoom") return <ZoomPanel lang={lang} />;
  if (panel === "legal") return <LegalPanel lang={lang} />;
  return null;
}

/** Installer le jeu sur l'écran d'accueil : un bouton quand le navigateur le permet, sinon le chemin. */
function InstallEntry(props: {
  readonly install: InstallMode;
  readonly installer: Installer;
  readonly lang: Lang;
}) {
  const { install, installer, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  if (install === "done") {
    return (
      <p className="account-note" data-testid="install-done">
        {t("install.done")}
      </p>
    );
  }
  return (
    <div className="menu-install" data-testid="menu-install">
      <strong>{t("menu.install")}</strong>
      <span>{t("install.text")}</span>
      {install === "button" && (
        <button
          type="button"
          className="button button-small"
          data-testid="install-button"
          onClick={installer.install}
        >
          {t("install.button")}
        </button>
      )}
      {install === "ios" && <span data-testid="install-ios">{t("install.ios")}</span>}
      {install === "menu" && <span data-testid="install-menu">{t("install.menu")}</span>}
    </div>
  );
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
  const [panel, setPanel] = useState<Panel>("home");
  const [busy, setBusy] = useState(false);
  /** Les statistiques : `undefined` tant qu'on ne sait pas, `null` pour un compte ordinaire. */
  const [stats, setStats] = useState<GameStats | null | undefined>(undefined);
  /** La triche : `null` tant qu'on ne sait pas, et pour un compte ordinaire. */
  const [cheat, setCheat] = useState<CheatViewRead | null>(null);
  const install = useSyncExternalStore(installer.subscribe, installer.mode);

  // Seul un gardien voit l'entrée des statistiques et celle de la triche : on le demande au
  // serveur, une fois.
  useEffect(() => {
    if (community === null) return;
    let alive = true;
    void community.stats().then((found) => {
      if (alive) setStats(found);
    });
    void community.cheat({}).then((found) => {
      if (alive) setCheat(cheatViewOf(found));
    });
    return () => {
      alive = false;
    };
  }, [community]);

  // « Pas de triche » et « Triche » : la réponse est la liste à jour ; une panne garde celle d'avant.
  const decide = async (request: CheatRequest): Promise<CheatOutcome> => {
    if (community === null) return "failed";
    const found = await community.cheat(request);
    setCheat((shown) => cheatViewOf(found) ?? shown);
    return cheatOutcome(found);
  };

  /**
   * Une entrée du menu ; `waiting` y met un point rouge qui compte, et le dit dans son nom ;
   * `open` remplace l'ouverture ordinaire (pour compter un geste, par exemple).
   */
  const entry = (target: Panel, label: TextKey, waiting?: CheatWaiting, open?: () => void) => (
    <button
      type="button"
      className="menu-entry"
      data-testid={`menu-${target}`}
      aria-label={waiting?.name}
      onClick={() => {
        if (open === undefined) setPanel(target);
        else open();
      }}
    >
      {t(label)} <CountDot count={waiting?.count} lang={lang} testId={`menu-${target}-count`} />
      <GoMark />
    </button>
  );

  return (
    <div className="veil veil-bottom" onClick={onClose}>
      <div
        className="sheet sheet-tall"
        role="dialog"
        aria-modal="true"
        data-testid="account"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="sheet-head sheet-head-plain">
          <div>
            <h2>{t(PANEL_TITLE[panel])}</h2>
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
          <nav className="menu" data-testid="menu">
            <SettingsEntries
              lang={lang}
              onSwitchLang={onSwitchLang}
              {...(onWords === undefined ? {} : { onWords })}
            />
            {entry("updates", "menu.updates", undefined, () => {
              openUpdates(setPanel);
            })}
            {entry("sound", "menu.sound")}
            <ZoomEntry lang={lang} onOpen={setPanel} />
            <NotifyEntry lang={lang} tier={tier} community={community} onOpen={setPanel} />
            {community !== null && entry("feedback", "menu.feedback")}
            <InstallEntry install={install} installer={installer} lang={lang} />
            {entry("legal", "menu.legal")}
            {stats !== null && stats !== undefined && entry("stats", "menu.stats")}
            {cheat !== null && entry("cheat", "menu.cheat", cheatWaiting(cheat, lang))}
            {community !== null && entry("delete", "menu.delete")}
          </nav>
        )}

        {panel === "feedback" && community !== null && (
          <FeedbackPanel community={community} lang={lang} />
        )}
        <PlainPanel panel={panel} lang={lang} tier={tier} />
        <NotifyPanel shown={panel === "notify"} lang={lang} tier={tier} community={community} />
        {panel === "stats" && stats !== null && stats !== undefined && (
          <StatsPanel stats={stats} lang={lang} />
        )}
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
      </div>
    </div>
  );
}
