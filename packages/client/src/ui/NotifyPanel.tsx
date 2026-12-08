import { NOTIFY } from "@o27/data";
import type { NotifyKind, TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import type { Community } from "../game/community";
import {
  chooseKinds,
  deviceNotifySupport,
  loadKinds,
  sharedBrowserPush,
  shownKinds,
  withKind,
} from "../game/notify";
import type { DevicePush, NotifyOutcome, NotifyServer, NotifySupport } from "../game/notify";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./Filters.css";
import "./NotifyPanel.css";

/**
 * L'entrée « Notifications » de « Ma partie » : seulement si le jeu a un serveur, si l'appareil
 * peut en recevoir (ou peut le faire une fois installé, sur iPhone), et si le palier a ouvert au
 * moins une sorte. Sinon, rien à l'écran.
 */
export function NotifyEntry({
  lang,
  tier,
  community,
  onOpen,
  support = deviceNotifySupport(),
}: {
  readonly lang: Lang;
  readonly tier: number;
  readonly community: Community | null;
  /** Ouvre la fiche : reçoit son nom, « notify ». */
  readonly onOpen: (panel: "notify") => void;
  readonly support?: NotifySupport;
}) {
  if (community === null || support === "none" || shownKinds(tier).length === 0) return null;
  return (
    <button
      type="button"
      className="menu-entry"
      data-testid="menu-notify"
      onClick={() => {
        onOpen("notify");
      }}
    >
      {translate(lang, "menu.notify")} <span aria-hidden="true">→</span>
    </button>
  );
}

const KIND_TEXT: Readonly<Record<NotifyKind, TextKey>> = {
  attack: "notify.kind.attack",
  shield: "notify.kind.shield",
  build: "notify.kind.build",
};

/** Le nom d'une sorte, son délai rempli depuis `data` (règle B-24). */
export function kindName(lang: Lang, kind: NotifyKind): string {
  return fillText(translate(lang, KIND_TEXT[kind]), { minutes: NOTIFY.shieldLeadMinutes });
}

/** Ce que dit la fiche après un choix qui n'a pas abouti. */
const OUTCOME_TEXT: Readonly<Record<Exclude<NotifyOutcome, "done">, TextKey>> = {
  denied: "notify.denied",
  failed: "notify.failed",
};

/** Une sorte, allumée ou éteinte. `chosen` à `null` : pas encore lu, le bouton attend. */
function KindRow({
  lang,
  kind,
  chosen,
  busy,
  onToggle,
}: {
  readonly lang: Lang;
  readonly kind: NotifyKind;
  readonly chosen: readonly NotifyKind[] | null;
  readonly busy: boolean;
  readonly onToggle: (kind: NotifyKind, on: boolean) => void;
}) {
  const on = chosen?.includes(kind) === true;
  return (
    <div className="notify-panel-row">
      <span id={`notify-${kind}-label`}>{kindName(lang, kind)}</span>
      {/* Un nom fixe, celui de la sorte : aria-pressed dit si elle est allumée (règle F-11). */}
      <button
        type="button"
        className="filter-chip notify-panel-toggle"
        aria-pressed={on}
        aria-labelledby={`notify-${kind}-label`}
        data-testid={`notify-${kind}`}
        disabled={busy || chosen === null}
        onClick={() => {
          onToggle(kind, !on);
        }}
      >
        {translate(lang, on ? "notify.on" : "notify.off")}
      </button>
    </div>
  );
}

/** Ce que dit la fiche quand un choix, ou la lecture, n'a pas abouti ; rien sinon. */
function NotifyAlert({
  lang,
  outcome,
}: {
  readonly lang: Lang;
  readonly outcome: NotifyOutcome | null;
}) {
  if (outcome === null || outcome === "done") return null;
  return (
    <p className="notify-panel-alert" role="alert" data-testid="notify-alert">
      {translate(lang, OUTCOME_TEXT[outcome])}
    </p>
  );
}

/**
 * Les lignes de la fiche : une par sorte ouverte, allumée ou éteinte. Sur un iPhone où le jeu
 * n'est pas installé, seulement le chemin pour l'installer. Si ce que l'appareil a choisi n'a
 * pas pu être lu (`chosen` à `null` et `failed`), la panne seulement : jamais un « tout éteint »
 * qui serait faux.
 */
export function NotifyRows({
  lang,
  kinds,
  support,
  chosen,
  busy,
  outcome,
  onToggle,
}: {
  readonly lang: Lang;
  readonly kinds: readonly NotifyKind[];
  readonly support: NotifySupport;
  readonly chosen: readonly NotifyKind[] | null;
  readonly busy: boolean;
  readonly outcome: NotifyOutcome | null;
  readonly onToggle: (kind: NotifyKind, on: boolean) => void;
}) {
  if (support === "install") {
    return (
      <p className="notify-panel-note" data-testid="notify-ios">
        {translate(lang, "notify.ios")}
      </p>
    );
  }
  const unread = chosen === null && outcome === "failed";
  return (
    <>
      <p className="notify-panel-note">{translate(lang, "notify.text")}</p>
      {!unread &&
        kinds.map((kind) => (
          <KindRow
            key={kind}
            lang={lang}
            kind={kind}
            chosen={chosen}
            busy={busy}
            onToggle={onToggle}
          />
        ))}
      <NotifyAlert lang={lang} outcome={outcome} />
    </>
  );
}

/**
 * La fiche « Notifications » (QV-20, ADR 0083) : elle lit ce que l'appareil a choisi, puis
 * chaque bouton allume ou éteint une sorte. Allumer la première demande l'autorisation du
 * navigateur : c'est le geste du joueur, jamais à l'arrivée.
 */
function NotifyBody({
  lang,
  tier,
  support,
  server,
  device,
}: {
  readonly lang: Lang;
  readonly tier: number;
  readonly support: NotifySupport;
  readonly server: NotifyServer;
  readonly device: DevicePush;
}) {
  const [chosen, setChosen] = useState<readonly NotifyKind[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<NotifyOutcome | null>(null);

  useEffect(() => {
    if (support !== "ok") return;
    let alive = true;
    void loadKinds(device, server).then((found) => {
      if (!alive) return;
      // Pas de réponse : la fiche le dit, et ne propose rien de faux.
      if (found === null) setOutcome("failed");
      else setChosen(found);
    });
    return () => {
      alive = false;
    };
  }, [device, server, support]);

  const toggle = (kind: NotifyKind, on: boolean): void => {
    const next = withKind(chosen ?? [], kind, on);
    setBusy(true);
    void chooseKinds(device, server, next, lang).then((result) => {
      setBusy(false);
      setOutcome(result);
      if (result === "done") setChosen(next);
    });
  };

  return (
    <div className="notify-panel" data-testid="notify-panel">
      <NotifyRows
        lang={lang}
        kinds={shownKinds(tier)}
        support={support}
        chosen={chosen}
        busy={busy}
        outcome={outcome}
        onToggle={toggle}
      />
    </div>
  );
}

/** La fiche, montée seulement quand elle est ouverte et que le jeu a un serveur. */
export function NotifyPanel({
  shown,
  lang,
  tier,
  community,
}: {
  readonly shown: boolean;
  readonly lang: Lang;
  readonly tier: number;
  readonly community: Community | null;
}) {
  if (!shown || community === null) return null;
  return (
    <NotifyBody
      lang={lang}
      tier={tier}
      support={deviceNotifySupport()}
      server={community.notify}
      device={sharedBrowserPush()}
    />
  );
}
