import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import { useEffect } from "react";
import type { CSSProperties } from "react";
import { organelleWaiting } from "../game/buildingHomes";
import { buildLeft } from "../game/cellFacts";
import { coreSlots } from "../game/cellSlots";
import type { RingSlot, SlotLook } from "../game/cellSlots";
import { isArrow, slideTouch, toPlace } from "../game/slideLayout";
import type { SlideLook } from "../game/slideLook";
import type { Movable } from "../game/slidePlace";
import { settledSpoken } from "../game/slideSpoken";
import { livingSeats } from "../game/livingSeats";
import { buildProgress } from "../game/slideSteps";
import { badgeText } from "../game/tabs";
import type { Rubric, Waiting } from "../game/tabs";
import type { Lang } from "../game/text";
import { translate } from "../game/text";
import { isVisible } from "../game/unlock";
import { finishChoice } from "../game/slideFinish";
import { useLivingSlide } from "../game/useLivingSlide";
import { useSlideMoves } from "../game/useSlideMoves";
import type { SlideMoves } from "../game/useSlideMoves";
import { useSlidePlaces, useTimerSeat } from "../game/useSlidePlaces";
import type { Marked, SlidePlaces } from "../game/useSlidePlaces";
import { SlideFinish } from "./SlideFinish";
import { SlideOrganelle } from "./SlideOrganelle";
import { SlideSea } from "./SlideSea";
import { SlideTimer } from "./SlideTimer";
import "./SlideLayer.css";

export interface SlideLayerProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly shown: boolean;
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
  readonly onOrder: (order: Order) => boolean;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onHold: (held: boolean) => void;
}

function Landing({ moves, places }: { readonly moves: SlideMoves; readonly places: SlidePlaces }) {
  if (moves.aim === null) return null;
  const { x, y } = toPlace(moves.aim, places.field);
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
  const places = useSlidePlaces(state, slots, look.layout, props.shown);
  const moves = useSlideMoves(places, movable, {
    layout: look.layout,
    change: (layout) => {
      props.onLook({ ...look, layout });
    },
    lift: props.onLift,
  });
  const { drag, holding, settled } = moves;
  const held = holding !== null;
  useLivingSlide(places.plate, props.shown && drag === null, livingSeats(slots, look.wash));
  useEffect(() => {
    if (!held) return undefined;
    onHold(true);
    return () => {
      onHold(false);
    };
  }, [held, onHold]);
  const mark = (slot: SlotLook): Marked => ({
    slot,
    left: buildLeft(lang, slot, state.now, timers),
    badge: badgeText(organelleWaiting(slot.id, props.waiting)),
  });
  const core = coreSlots(state).map(mark);
  const marks = [...core, ...slots.map(mark)];
  const choice = choosing ? null : finishChoice(state);
  const word = choice === null ? null : translate(lang, "action.finish");
  const seat = useTimerSeat(marks, places, word);
  const isFinish = choice !== null && !held && drag === null;
  const timerSeat = isFinish ? null : seat;
  const works = marks.find((one) => one.left !== null);
  return (
    <div className="slide-organelles" ref={places.plate}>
      {slots.map((slot, rank) => (
        <SlideOrganelle
          key={slot.id}
          lang={lang}
          marked={mark(slot)}
          seat={timerSeat}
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
            if (!movable || !isArrow(event)) return;
            event.preventDefault();
            moves.press(slot.id, event.key);
          }}
          onBlur={moves.rest}
        />
      ))}
      {core.map((marked) => (
        <span key="core" className="slide-core" data-testid="slide-core">
          <SlideTimer left={marked.left} seat={timerSeat} />
        </span>
      ))}
      <SlideFinish
        {...{ state, lang, seat }}
        choice={isFinish ? choice : null}
        work={works ?? null}
        place={places.placeOf(works?.slot.id ?? "nucleus")}
        onOrder={props.onOrder}
        onOpen={props.onOpen}
      />
      <Landing moves={moves} places={places} />
      {holding !== null && (
        <SlideSea
          lang={lang}
          holding={holding}
          handlers={moves.bind(holding.id)}
          onGrip={moves.grip}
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
