import type { crisisOf, leviathanThreat, nextOpening, playerAnoxia } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { fillText } from "../game/researchTree";
import { screenAlerts } from "../game/screenAlerts";
import type { ScreenAlert } from "../game/screenAlerts";
import { formatCountdown } from "../game/text";
import type { Lang } from "../game/text";
import type { TutorialView } from "../game/useTutorial";
import { openingName } from "./CalendarSheet";
import { InfoRail } from "./InfoRail";
import type { RailItem } from "./InfoRail";
import { TutorialBand } from "./TutorialLayer";
import "./ScreenNotes.css";

type Translate = (key: TextKey) => string;
type Crisis = NonNullable<ReturnType<typeof crisisOf>>;

interface Props {
  readonly t: Translate;
  readonly lang: Lang;
  readonly now: number;
  readonly upcoming: ReturnType<typeof nextOpening> | null;
  readonly warning: number | null;
  readonly crisis: ReturnType<typeof crisisOf> | null;
  readonly anoxia: ReturnType<typeof playerAnoxia> | null;
  readonly threat: ReturnType<typeof leviathanThreat> | null;
  readonly tutorial: TutorialView;
  readonly onCalendar: () => void;
  readonly onCrisis: () => void;
  readonly onEvents: () => void;
}

/** Un pictogramme de la colonne, au trait, comme les onglets. */
function Glyph({ children }: { readonly children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Le nom d'une alerte et le temps qui reste, comme dans les anciens bandeaux. */
function StripText({ name, left }: { readonly name: string; readonly left: string }) {
  return (
    <>
      <strong>{name}</strong>
      <span className="season-next-left">{left}</span>
    </>
  );
}

/** Une alerte dans le repère « Alertes » : un bouton quand elle ouvre quelque chose. */
function AlertStrip({ alert, props }: { readonly alert: ScreenAlert; readonly props: Props }) {
  const text = <StripText name={alertName(alert, props)} left={alertLeft(alert, props)} />;
  if (alert === "attack")
    return (
      <p className="season-next is-danger" data-testid="attack-strip">
        {text}
      </p>
    );
  if (alert === "crisis")
    return (
      <button
        type="button"
        className="season-next is-danger"
        data-testid="crisis-strip"
        onClick={props.onCrisis}
      >
        {text}
      </button>
    );
  return (
    <button
      type="button"
      className="season-next is-danger"
      data-testid={alert === "anoxia" ? "anoxia-strip" : "leviathan-strip"}
      onClick={props.onEvents}
    >
      {text}
    </button>
  );
}

/** Le nom d'une alerte, tel que le lecteur d'écran l'annonce. */
function alertName(alert: ScreenAlert, props: Props): string {
  const { t, crisis } = props;
  if (alert === "attack") return t("alarm.attack");
  if (alert === "crisis" && crisis !== null) return t(`crisis.${crisis.kind}.name`);
  if (alert === "anoxia") return t("state.anoxic");
  return t("state.leviathanNear");
}

/** « dans 3 h 00 », « Fin dans 2 h » : une phrase, le compte à rebours à sa place. */
function leftText(key: TextKey, ms: number, props: Props): string {
  return fillText(props.t(key), { t: formatCountdown(ms, props.lang) });
}

function crisisLeft(crisis: Crisis, props: Props): string {
  return crisis.phase === "warning"
    ? leftText("rail.left.crisisWarning", crisis.startsAt - props.now, props)
    : leftText("rail.left.crisisOn", crisis.endsAt - props.now, props);
}

/** Le temps qui reste avant (ou pendant) une alerte. */
function alertLeft(alert: ScreenAlert, props: Props): string {
  const { now, warning, crisis, anoxia, threat } = props;
  if (alert === "attack" && warning !== null) return leftText("rail.left.in", warning - now, props);
  if (alert === "crisis" && crisis !== null) return crisisLeft(crisis, props);
  if (alert === "anoxia" && anoxia !== null)
    return leftText("rail.left.endsIn", anoxia.endsAt - now, props);
  if (threat !== null) return leftText("rail.left.nextStrike", threat.strikesAt - now, props);
  return "";
}

function alertsItem(alerts: readonly ScreenAlert[], props: Props): RailItem {
  const { t } = props;
  const count = String(alerts.length);
  return {
    id: "alerts",
    gesture: "railAlerts",
    label: t("rail.alerts"),
    voice: fillText(t("rail.alertsVoice"), { n: count }),
    danger: true,
    badge: count,
    icon: (
      <Glyph>
        <path d="M12 3 22 20H2Z" />
        <path d="M12 9.5v5" />
        <path d="M12 17.2v.3" />
      </Glyph>
    ),
    body: () => alerts.map((alert) => <AlertStrip key={alert} alert={alert} props={props} />),
  };
}

function tutoItem(props: Props): RailItem | null {
  const { t, tutorial } = props;
  const band = tutorial.band;
  if (band === null) return null;
  const step = { n: String(Math.min(band.done + 1, band.total)), m: String(band.total) };
  return {
    id: "tuto",
    gesture: "railTuto",
    label: t("rail.tuto"),
    voice: fillText(t("rail.tutoVoice"), step),
    badge: fillText(t("tuto.taps"), step),
    // Chaque nouvel objectif s'ouvre de lui-même : le joueur lit ce qu'il a à faire.
    wake: `${band.id}:${String(band.done)}`,
    icon: (
      <Glyph>
        <path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3Z" />
        <path d="M21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7Z" />
      </Glyph>
    ),
    body: () => (
      <TutorialBand t={t} band={band} onSkip={tutorial.skip} onSkipAll={tutorial.skipAll} />
    ),
  };
}

function eventsItem(props: Props): RailItem | null {
  const { t, lang, now, upcoming } = props;
  if (upcoming === null) return null;
  return {
    id: "events",
    gesture: "railEvents",
    label: t("rail.events"),
    voice: t("rail.events"),
    icon: (
      <Glyph>
        <rect x="3.5" y="5" width="17" height="15" rx="1" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </Glyph>
    ),
    body: () => (
      <button
        type="button"
        className="season-next"
        data-testid="season-next"
        onClick={props.onCalendar}
      >
        <span className="season-next-label">{t("label.nextOpening")}</span>
        <strong>{openingName(lang, upcoming)}</strong>
        <span className="season-next-left">
          {leftText("rail.left.in", upcoming.at - now, props)}
        </span>
      </button>
    ),
  };
}

/**
 * Ce qui était en bandeaux sous les compteurs, rangé en trois repères à gauche (ADR 0085) : les
 * alertes (attaque, crise, zone anoxique, Léviathan), le tuto en cours, et les événements (la
 * prochaine ouverture). Chaque repère n'existe que s'il a quelque chose à dire ; leur contenu est
 * celui des anciens bandeaux, avec les mêmes boutons. Une alerte qui arrive est annoncée au
 * lecteur d'écran, repère ouvert ou non.
 */
export function ScreenNotes(props: Props) {
  const alerts = screenAlerts(props);
  const items = [
    alerts.length > 0 ? alertsItem(alerts, props) : null,
    tutoItem(props),
    eventsItem(props),
  ].filter((item) => item !== null);
  return (
    <>
      <div className="screen-notes-voice" role="alert" data-testid="alerts-voice">
        {alerts.map((alert) => (
          <p key={alert}>{alertName(alert, props)}</p>
        ))}
      </div>
      <InfoRail name={props.t("rail.label")} items={items} avoid={props.tutorial.ring} />
    </>
  );
}
