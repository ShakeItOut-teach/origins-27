import { onLand } from "@o27/core";
import type { PlayerState, crisisOf, leviathanThreat, nextOpening, playerAnoxia } from "@o27/core";
import type { TextKey } from "@o27/data";
import { landWordKey } from "../game/eventNames";
import { railLegend } from "../game/railLegend";
import { screenAlerts } from "../game/screenAlerts";
import { alertLeft, countdown } from "../game/alertLeft";
import type { Left } from "../game/alertLeft";
import { eventsNote } from "../game/startReserve";
import type { ScreenAlert } from "../game/screenAlerts";
import { fillText } from "../game/text";
import { isVisible } from "../game/unlock";
import { tutorialText } from "../game/tutorial";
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
  if (props.icons.every((icon) => icon === undefined)) return null;
  return (
    <LazyLegend
      lang={lang}
      gesture="legendRail"
      entries={() => railLegend(lang, props.icons)}
      testId="rail-legend"
    />
  );
}

/** Une alerte dans le repère « Alertes » : un bouton quand elle ouvre quelque chose. */
function AlertStrip({ alert, props }: { readonly alert: ScreenAlert; readonly props: Props }) {
  const text = <StripText name={alertName(alert, props)} left={leftOf(alert, props)} />;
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

/** Le temps d'une alerte, lu dans src/game avec l'heure de l'état. */
function leftOf(alert: ScreenAlert, props: Props): Left | null {
  return alertLeft(alert, { ...props, now: props.state.now });
}

function leaving(props: Props, leave: () => void): Props {
  const then = (open: () => void) => () => {
    leave();
    open();
  };
  return {
    ...props,
    onCalendar: then(props.onCalendar),
    onCrisis: then(props.onCrisis),
    onEvents: then(props.onEvents),
  };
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
    body: (leave) => [
      ...alerts.map((alert) => (
        <AlertStrip key={alert} alert={alert} props={leaving(props, leave)} />
      )),
      <RailLegend
        key="legend"
        props={props}
        icons={alerts.map((alert) => leftOf(alert, props)?.icon)}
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

function NextOpening({
  upcoming,
  props,
}: {
  readonly upcoming: Props["upcoming"];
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
      {upcoming === null ? (
        <strong>{t("rub.calendar")}</strong>
      ) : (
        <>
          <span className="season-next-label">{t("label.nextOpening")}</span>
          <strong>{openingName(lang, upcoming)}</strong>
          <StripLeft
            left={countdown("time", "rail.left.in", upcoming.at - props.state.now, props)}
          />
        </>
      )}
    </button>
  );
}

/**
 * Les événements : la prochaine ouverture, et la veille de la fin de la réserve de départ, son
 * annonce (ADR 0141, RD-01). Ce jour-là, le repère s'ouvre de lui-même : le joueur lit que le
 * « max » baissera demain avant de le voir baisser.
 */
function eventsItem(props: Props): RailItem | null {
  const { t } = props;
  const note = eventsNote(props.state, props.lang, isVisible("calendar", props.state.tier));
  if (note === null) return null;
  return {
    id: "events",
    gesture: "railEvents",
    label: t("rail.events"),
    voice: t("rail.events"),
    ...(note.wake ? { wake: "reserveEnd" } : {}),
    icon: <LineIcon name="events" />,
    body: (leave) => <EventsBody reserveEnd={note.reserveEnd} props={leaving(props, leave)} />,
  };
}

/** Le repère des événements ouvert : l'annonce de la veille d'abord, puis la prochaine ouverture. */
export function EventsBody({
  reserveEnd,
  props,
}: {
  readonly reserveEnd: string | null;
  readonly props: Props;
}) {
  const { upcoming } = props;
  const tier = props.state.tier;
  return (
    <>
      {reserveEnd !== null && (
        <p className="sheet-role" data-testid="reserve-end-notice">
          {reserveEnd}
        </p>
      )}
      {isVisible("calendar", tier) && <NextOpening upcoming={upcoming} props={props} />}
      {isVisible("zoneEvents", tier) && (
        <button
          type="button"
          className="season-next"
          data-testid="events-open"
          onClick={props.onEvents}
        >
          <strong>{props.t("rub.events")}</strong>
        </button>
      )}
      {upcoming !== null && <RailLegend props={props} icons={["time"]} />}
    </>
  );
}

/**
 * Ce qui était en bandeaux sous les compteurs, rangé en trois repères dans la barre du haut (ADR 0085, 0128) : les
 * alertes (crise, zone anoxique, Léviathan ; l'attaque a sa bande, ADR 0102), le tuto en cours, et les événements (la
 * prochaine ouverture, la fin de la réserve de départ). Chaque repère n'existe que s'il a quelque chose à dire ; leur contenu est
 * celui des anciens bandeaux, avec les mêmes boutons. Une alerte qui arrive est annoncée au
 * lecteur d'écran, repère ouvert ou non.
 */
export function ScreenNotes(props: Props) {
  const { t, tutorial } = props;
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
      <div className="screen-notes-voice" role="status" data-testid="tuto-voice">
        {tutorial.band !== null && tutorialText(t(`tuto.${tutorial.band.id}.goal`), t)}
      </div>
      <InfoRail name={t("rail.label")} items={items} avoid={tutorial.ring} />
    </>
  );
}
