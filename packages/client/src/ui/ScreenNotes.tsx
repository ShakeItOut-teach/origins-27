import { onLand } from "@o27/core";
import type { PlayerState, crisisOf, leviathanThreat, nextOpening, playerAnoxia } from "@o27/core";
import type { TextKey } from "@o27/data";
import { landWordKey } from "../game/eventNames";
import { legendOf, line } from "../game/facts";
import { fillText } from "../game/researchTree";
import { screenAlerts } from "../game/screenAlerts";
import { startReserveEndNotice } from "../game/startReserve";
import type { ScreenAlert } from "../game/screenAlerts";
import { formatCountdown } from "../game/text";
import type { Lang } from "../game/text";
import type { TutorialView } from "../game/useTutorial";
import { openingName } from "./CalendarSheet";
import { LineIcon } from "./LineIcon";
import { InfoRail } from "./InfoRail";
import { LazyLegend } from "./LazyLegend";
import type { RailItem } from "./InfoRail";
import { TutorialBand } from "./TutorialLayer";
import "./ScreenNotes.css";

type Translate = (key: TextKey) => string;
type Crisis = NonNullable<ReturnType<typeof crisisOf>>;

interface Props {
  readonly t: Translate;
  readonly lang: Lang;
  /** L'heure, et la terre ferme pour un APEX (ADR 0115). */
  readonly state: PlayerState;
  readonly upcoming: ReturnType<typeof nextOpening> | null;
  readonly crisis: ReturnType<typeof crisisOf> | null;
  readonly anoxia: ReturnType<typeof playerAnoxia> | null;
  readonly threat: ReturnType<typeof leviathanThreat> | null;
  readonly tutorial: TutorialView;
  readonly onCalendar: () => void;
  readonly onCrisis: () => void;
  readonly onEvents: () => void;
}

/** Le temps d'une alerte en icône et en chiffre (G-60) ; la phrase reste dite aux lecteurs d'écran. */
interface Left {
  readonly icon: "approach" | "time" | "attack";
  readonly text: string;
  readonly label: string;
}

/** Le nom d'une alerte, puis son icône et le compte à rebours. */
function StripText({ name, left }: { readonly name: string; readonly left: Left | null }) {
  return (
    <>
      <strong>{name}</strong>
      {left !== null && <StripLeft left={left} />}
    </>
  );
}

function StripLeft({ left }: { readonly left: Left }) {
  return (
    <span className="season-next-left" role="img" aria-label={left.label}>
      <LineIcon name={left.icon} size={20} />
      {left.text}
    </span>
  );
}

/** Le « ? » d'un repère (G-60) : les icônes de ses comptes à rebours, une fois chacune. */
function RailLegend(props: {
  readonly props: Props;
  readonly icons: readonly (Left["icon"] | undefined)[];
}) {
  const { lang } = props.props;
  const shown = props.icons.flatMap((icon) => (icon === undefined ? [] : [line(icon)]));
  if (shown.length === 0) return null;
  return (
    <LazyLegend
      lang={lang}
      gesture="legendRail"
      entries={() => legendOf(lang, shown)}
      testId="rail-legend"
    />
  );
}

/** Une alerte dans le repère « Alertes » : un bouton quand elle ouvre quelque chose. */
function AlertStrip({ alert, props }: { readonly alert: ScreenAlert; readonly props: Props }) {
  const text = <StripText name={alertName(alert, props)} left={alertLeft(alert, props)} />;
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
  if (alert === "crisis" && crisis !== null) return t(`crisis.${crisis.kind}.name`);
  const land = onLand(props.state);
  if (alert === "anoxia") return t(landWordKey(land, "state.anoxic"));
  return t(landWordKey(land, "state.leviathanNear"));
}

/** « dans 3 h 00 », « Fin dans 2 h » : une phrase, le compte à rebours à sa place. */
function leftText(key: TextKey, ms: number, props: Props): string {
  return fillText(props.t(key), { t: formatCountdown(ms, props.lang) });
}

/** Le compte à rebours, son icône et sa phrase. */
function left(icon: Left["icon"], key: TextKey, ms: number, props: Props): Left {
  return { icon, text: formatCountdown(ms, props.lang), label: leftText(key, ms, props) };
}

function crisisLeft(crisis: Crisis, props: Props): Left {
  return crisis.phase === "warning"
    ? left("approach", "rail.left.crisisWarning", crisis.startsAt - props.state.now, props)
    : left("time", "rail.left.crisisOn", crisis.endsAt - props.state.now, props);
}

/** Le temps qui reste avant (ou pendant) une alerte : ce qui arrive, ce qui finit, la frappe. */
export function alertLeft(alert: ScreenAlert, props: Props): Left | null {
  const { crisis, anoxia, threat } = props;
  const now = props.state.now;
  if (alert === "crisis" && crisis !== null) return crisisLeft(crisis, props);
  if (alert === "anoxia" && anoxia !== null)
    return left("time", "rail.left.endsIn", anoxia.endsAt - now, props);
  if (threat !== null) return left("attack", "rail.left.nextStrike", threat.strikesAt - now, props);
  return null;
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
    icon: <LineIcon name="alert" />,
    body: () => [
      ...alerts.map((alert) => <AlertStrip key={alert} alert={alert} props={props} />),
      <RailLegend
        key="legend"
        props={props}
        icons={alerts.map((alert) => alertLeft(alert, props)?.icon)}
      />,
    ],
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
    icon: <LineIcon name="tuto" />,
    body: () => (
      <TutorialBand t={t} band={band} onSkip={tutorial.skip} onSkipAll={tutorial.skipAll} />
    ),
  };
}

/** La prochaine ouverture du calendrier, un bouton qui l'ouvre. */
function NextOpening({
  upcoming,
  props,
}: {
  readonly upcoming: NonNullable<Props["upcoming"]>;
  readonly props: Props;
}) {
  const { t, lang } = props;
  return (
    <button
      type="button"
      className="season-next"
      data-testid="season-next"
      onClick={props.onCalendar}
    >
      <span className="season-next-label">{t("label.nextOpening")}</span>
      <strong>{openingName(lang, upcoming)}</strong>
      <StripLeft left={left("time", "rail.left.in", upcoming.at - props.state.now, props)} />
    </button>
  );
}

/**
 * Les événements : la prochaine ouverture, et la veille de la fin de la réserve de départ, son
 * annonce (ADR 0141, RD-01). Ce jour-là, le repère s'ouvre de lui-même : le joueur lit que le
 * « max » baissera demain avant de le voir baisser.
 */
export function eventsItem(props: Props): RailItem | null {
  const { t, upcoming } = props;
  const reserveEnd = startReserveEndNotice(props.state, props.lang);
  if (upcoming === null && reserveEnd === null) return null;
  return {
    id: "events",
    gesture: "railEvents",
    label: t("rail.events"),
    voice: t("rail.events"),
    ...(reserveEnd === null ? {} : { wake: "reserveEnd" }),
    icon: <LineIcon name="events" />,
    body: () => (
      <>
        {reserveEnd !== null && (
          <p className="sheet-role" data-testid="reserve-end-notice">
            {reserveEnd}
          </p>
        )}
        {upcoming !== null && <NextOpening upcoming={upcoming} props={props} />}
        {upcoming !== null && <RailLegend props={props} icons={["time"]} />}
      </>
    ),
  };
}

/**
 * Ce qui était en bandeaux sous les compteurs, rangé en trois repères dans la barre du haut (ADR 0085, 0128) : les
 * alertes (crise, zone anoxique, Léviathan ; l'attaque a sa bande, ADR 0102), le tuto en cours, et les événements (la
 * prochaine ouverture, la fin de la réserve de départ). Chaque repère n'existe que s'il a quelque chose à dire ; leur contenu est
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
