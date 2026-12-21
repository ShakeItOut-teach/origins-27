import {
  depthAt,
  eventCovers,
  leviathanBeaten,
  leviathanKind,
  leviathanOffer,
  leviathanThreat,
  playerCell,
  visibleEvents,
} from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useState } from "react";
import { depthFact, eventsLegend, leftFact, whereFact } from "../game/eventFacts";
import { zoneEventKeys } from "../game/eventNames";
import { noteGesture } from "../game/gestures";
import { PageFrame } from "../game/pageFrame";
import { fillText, formatCountdown, formatDepth, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineFact } from "./LineFact";
import { PreySheet } from "./PreySheet";
import { ScreenLegend } from "./ScreenLegend";
import "./EventsSheet.css";
import { SheetFrame } from "./SheetFrame";

/**
 * La note du Léviathan (sa fiche de proie n'a pas encore d'icônes) : une phrase par clé, à trous
 * nommés (F-07), avec la frappe quand il menace votre cellule.
 */
function leviathanNote(state: PlayerState, lang: Lang, event: ZoneEvent): string {
  const threat = leviathanThreat(state);
  const strikes = threat !== null && threat.event.id === event.id;
  return fillText(
    translate(lang, strikes ? "event.leviathan.noteStrike" : "event.leviathan.note"),
    {
      text: translate(lang, zoneEventKeys(state, "leviathan").text),
      zone: translate(lang, zoneNameKey(event.zone)),
      depth: fillText(translate(lang, "label.depth"), {
        n: formatDepth(depthAt(event.x, event.y), lang),
      }),
      t: formatCountdown(event.endsAt - state.now, lang),
      s: strikes ? formatCountdown(threat.strikesAt - state.now, lang) : "",
    },
  );
}

interface ListProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté (la chasse au Léviathan part d'ici). */
  readonly onOrder: (order: Order) => boolean;
}

/**
 * La page des événements : la liste, et la fiche de celui qu'on a touché. C'est le seul endroit
 * d'où l'on ouvre un événement, et d'où part la chasse au Léviathan (la carte ne les montre pas,
 * ADR 0143, point 12).
 */
export function EventsSheet(props: ListProps) {
  const [open, setOpen] = useState<string | null>(null);
  return <EventsView {...props} open={open} onPick={setOpen} />;
}

/** La même page, sans état : la fiche ouverte est celle qu'on lui donne. */
export function EventsView(
  props: ListProps & {
    /** L'identifiant de l'événement dont la fiche est ouverte. */
    readonly open: string | null;
    /** Un événement touché (son identifiant), ou sa fiche fermée (`null`). */
    readonly onPick: (id: string | null) => void;
  },
) {
  const { state, lang, onClose, onPick } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const events = visibleEvents(state).filter(
    (event) => event.zone <= state.zone || eventCovers(event, playerCell(state)),
  );
  const picked = events.find((event) => event.id === props.open) ?? null;
  return (
    <SheetFrame
      title={t("label.events")}
      testId="events-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      {events.length === 0 && (
        <p className="sheet-role" data-testid="events-none">
          {t("state.noEvents")}
        </p>
      )}
      <ul className="event-list" data-testid="events-list">
        {events.slice(0, 12).map((event) => (
          <li key={event.id}>
            <button
              type="button"
              className={`event-row is-${event.kind}`}
              data-testid={`event-row-${event.id}`}
              data-kind={event.kind}
              onClick={() => {
                noteGesture("eventSheet");
                onPick(event.id);
              }}
            >
              <span className="event-dot" aria-hidden="true" />
              <span className="event-name">
                <strong>{t(zoneEventKeys(state, event.kind).name)}</strong>
                <EventPlace state={state} lang={lang} event={event} />
              </span>
              <LineFact className="event-left" fact={leftFact(lang, event.endsAt - state.now)} />
            </button>
          </li>
        ))}
      </ul>
      {events.length > 0 && (
        <ScreenLegend
          lang={lang}
          gesture="legendEvents"
          entries={() => eventsLegend(state, lang, events.slice(0, 12))}
          testId="events-legend"
        />
      )}
      {picked !== null && (
        // Dans un onglet, la fiche reste une fiche qui monte du bas, au-dessus de la page (G-16).
        <PageFrame.Provider value={false}>
          <EventSheet
            state={state}
            lang={lang}
            event={picked}
            onClose={() => {
              onPick(null);
            }}
            onOrder={props.onOrder}
          />
        </PageFrame.Provider>
      )}
    </SheetFrame>
  );
}

/** Le lieu d'un événement : le nom de sa zone, puis sa profondeur et sa distance en icônes. */
function EventPlace(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly event: ZoneEvent;
}) {
  const { state, lang, event } = props;
  return (
    <small className="event-place">
      <span>{translate(lang, zoneNameKey(event.zone))}</span>
      <LineFact fact={depthFact(lang, event)} />
      <LineFact fact={whereFact(state, lang, event)} />
    </small>
  );
}

interface SheetProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly event: ZoneEvent;
  readonly onClose: () => void;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
}

/** La fiche d'un événement. Le Léviathan s'affronte comme une proie ; les autres s'expliquent. */
export function EventSheet({ state, lang, event, onClose, onOrder }: SheetProps) {
  const t = (key: TextKey): string => translate(lang, key);
  if (event.kind === "leviathan") {
    const inRange = eventCovers(event, playerCell(state));
    return (
      <PreySheet
        state={state}
        lang={lang}
        target={{ id: event.id, kind: leviathanKind(event) }}
        offer={leviathanOffer(state, event, state.now)}
        title={t(zoneEventKeys(state, "leviathan").name)}
        note={leviathanNote(state, lang, event)}
        closed={
          leviathanBeaten(state, event) && state.hunt?.prey !== event.id
            ? t("event.leviathan.beaten")
            : event.zone > state.zone && !inRange
              ? t("state.zoneClosed")
              : null
        }
        order={(party) => ({ type: "huntLeviathan", event: event.id, party })}
        onClose={onClose}
        onOrder={(order) => {
          const sent = onOrder(order);
          if (sent && order.type === "huntLeviathan") onClose();
          return sent;
        }}
      />
    );
  }
  return (
    <SheetFrame
      title={t(zoneEventKeys(state, event.kind).name)}
      testId="event-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="sheet-role" data-testid="event-text">
        {t(zoneEventKeys(state, event.kind).text)}
      </p>
      <p className="sheet-level" data-testid="event-place">
        <EventPlace state={state} lang={lang} event={event} />
      </p>
      <p className="sheet-building" data-testid="event-left">
        <LineFact fact={leftFact(lang, event.endsAt - state.now)} />
      </p>
      <ScreenLegend
        lang={lang}
        gesture="legendEvents"
        entries={() => eventsLegend(state, lang, [event])}
        testId="event-legend"
      />
    </SheetFrame>
  );
}
