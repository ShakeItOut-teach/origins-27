import type { OrganelleId } from "@o27/data";
import type { CSSProperties } from "react";
import type { Seat, Seats } from "../game/slideMarks";
import type { Marked } from "../game/useSlidePlaces";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import "./SlotMarks.css";
import "./SlideMarks.css";

export function QueueMark(props: {
  readonly queued: number;
  readonly className: string;
  readonly testId?: string;
}) {
  return (
    <span className={props.className} aria-hidden="true" data-testid={props.testId}>
      <LineIcon name="queue" size={20} />
      {props.queued}
    </span>
  );
}

const seated = ({ x, y }: Seat): CSSProperties =>
  ({ "--mark-x": `${x.toFixed(1)}px`, "--mark-y": `${y.toFixed(1)}px` }) as CSSProperties;

function Pill(props: {
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly left: string | null;
  readonly queued: number;
  readonly seat: Seat;
}) {
  const { left, queued, seat } = props;
  const queueId = `slot-queue-${props.id}`;
  const style = seated(seat);
  const base = "slot-mark slide-mark";
  if (left === null)
    return (
      <span className={`${base} slide-mark-queued`} style={style} data-testid="slot-queued">
        <QueueMark queued={queued} className="slide-mark-queue" testId={queueId} />
      </span>
    );
  if (queued === 0)
    return (
      <span
        className={`${base} slide-mark-timer`}
        style={style}
        aria-hidden="true"
        data-testid="slot-timer"
      >
        {left}
      </span>
    );
  return (
    <span
      className={`${base} slide-mark-joined${seat.tall ? " is-tall" : ""}`}
      style={style}
      aria-hidden="true"
      data-testid="slot-joined"
    >
      <span data-testid="slot-timer">{left}</span>
      {!seat.tall && (
        <span className="slide-mark-dot">{translate(props.lang, "slide.joinedSep")}</span>
      )}
      <QueueMark queued={queued} className="slide-mark-queue" testId={queueId} />
    </span>
  );
}

export function SlideMarks(props: {
  readonly lang: Lang;
  readonly marked: Marked;
  readonly seats: Seats | undefined;
}) {
  const { slot, left, name } = props.marked;
  const pill = props.seats?.pill ?? null;
  const aim = props.seats?.name ?? null;
  return (
    <>
      {pill !== null && (
        <Pill lang={props.lang} id={slot.id} left={left} queued={slot.queued} seat={pill} />
      )}
      {aim !== null && (
        <span
          className="slot-mark slide-mark slide-mark-aim"
          style={seated(aim)}
          aria-hidden="true"
          data-testid="slot-aim"
        >
          {name}
        </span>
      )}
    </>
  );
}
