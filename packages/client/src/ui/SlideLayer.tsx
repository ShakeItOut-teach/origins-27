import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useEffect } from "react";
import type { CSSProperties } from "react";
import { organelleWaiting } from "../game/buildingHomes";
import { buildLeft } from "../game/cellFacts";
import { cellSlots } from "../game/cellSlots";
import type { RingSlot, SlotLook } from "../game/cellSlots";
import { ARROW_KEYS, slideTouch, toPlace } from "../game/slideLayout";
import type { SlideLook } from "../game/slideLook";
import type { Movable } from "../game/slidePlace";
import { settledSpoken } from "../game/slideSpoken";
import { buildProgress } from "../game/slideSteps";
import type { Rubric, Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useSlideMoves } from "../game/useSlideMoves";
import type { SlideMoves } from "../game/useSlideMoves";
import { useSeats, useSlidePlaces } from "../game/useSlidePlaces";
import type { Marked, SlidePlaces } from "../game/useSlidePlaces";
import { SlideMarks } from "./SlideMarks";
import { SlideOrganelle } from "./SlideOrganelle";
import { SlideSea } from "./SlideSea";
import "./SlideLayer.css";

const SEEN_AWAY = 0.15;

export interface SlideLayerProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slots: readonly RingSlot[];
  readonly look: SlideLook;
  readonly onLook: (next: SlideLook) => void;
  readonly movable: boolean;
  readonly choosing: boolean;
  readonly picked: Movable | null;
  readonly aimed: OrganelleId | null;
  readonly waiting?: Partial<Record<Rubric, Waiting>> | undefined;
  readonly onPick: (id: OrganelleId) => void;
  readonly onChoose: (id: Movable | null) => void;
  readonly onLift: () => void;
  readonly onHold: (held: boolean) => void;
}

function Landing({ moves, places }: { readonly moves: SlideMoves; readonly places: SlidePlaces }) {
  const { drag, aim } = moves;
  if (drag === null || aim === null) return null;
  const { field } = places;
  const from = places.pointOf(drag.id);
  const away = Math.hypot(
    from.x + drag.dx / field.unit - aim.x,
    from.y + drag.dy / field.unit - aim.y,
  );
  if (away < SEEN_AWAY) return null;
  const { x, y } = toPlace(aim, field);
  return (
    <span
      className="slide-landing"
      style={{ "--x": x, "--y": y } as CSSProperties}
      data-testid="slide-landing"
    />
  );
}

export function SlideLayer(props: SlideLayerProps) {
  const { state, lang, slots, look, choosing, picked, movable, onHold } = props;
  const timers = isVisible("constructionTimer", state.tier);
  const levels = isVisible("buildSlots", state.tier);
  const places = useSlidePlaces(state, slots, look.layout);
  const moves = useSlideMoves(places, movable, {
    layout: look.layout,
    change: (layout) => {
      props.onLook({ ...look, layout });
    },
    lift: props.onLift,
  });
  const { drag, holding, settled } = moves;
  const held = holding !== null;
  useEffect(() => {
    onHold(held);
  }, [held, onHold]);
  const mark = (slot: SlotLook): Marked => ({
    slot,
    left: buildLeft(lang, slot, state.now, timers),
    waiting: organelleWaiting(slot.id, props.waiting) !== undefined,
    name: props.aimed === slot.id ? translate(lang, `organelle.${slot.id}.name`) : null,
  });
  const core = levels
    ? cellSlots(state)
        .filter((slot) => slot.id === "nucleus")
        .map(mark)
    : [];
  const seats = useSeats([...core, ...slots.map(mark)], places);
  return (
    <div className="slide-organelles" ref={places.plate}>
      {slots.map((slot, rank) => (
        <SlideOrganelle
          key={slot.id}
          lang={lang}
          marked={mark(slot)}
          seats={seats.get(slot.id)}
          place={places.shown[slot.id]}
          from={settled?.id === slot.id ? settled : null}
          now={state.now}
          progress={buildProgress(state, slot.id)}
          wash={look.wash[slot.id]}
          timers={timers}
          levels={levels}
          aimed={props.aimed === slot.id}
          waiting={organelleWaiting(slot.id, props.waiting)}
          pace={(rank * 0.37) % 1}
          picked={choosing && picked === slot.id}
          movable={movable}
          drag={drag?.id === slot.id ? drag : null}
          handlers={moves.bind(slot.id)}
          onClick={() => {
            const touch = slideTouch(choosing, picked, slot.id);
            if (touch.kind === "open") props.onPick(touch.id);
            else props.onChoose(touch.id);
          }}
          onKeyDown={(event) => {
            if (!movable || !ARROW_KEYS.split(" ").includes(event.key)) return;
            event.preventDefault();
            moves.press(slot.id, event.key);
          }}
          onBlur={moves.rest}
        />
      ))}
      {core.map((marked) => (
        <span key="core" className="slide-core">
          <SlideMarks lang={lang} marked={marked} seats={seats.get("nucleus")} />
        </span>
      ))}
      <Landing moves={moves} places={places} />
      {holding !== null && (
        <SlideSea
          lang={lang}
          holding={holding}
          onLeave={moves.leave}
          onTouch={moves.touch}
          onNudge={moves.nudge}
        />
      )}
      {movable && (
        <p className="voice-only" role="status" data-testid="slide-said">
          {settled !== null && settledSpoken(lang, settled.id, settled.place)}
        </p>
      )}
    </div>
  );
}
