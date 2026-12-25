import type { PlayerState } from "@o27/core";
import { useRef, useState } from "react";
import { queuedNames } from "../game/buildQueue";
import { noteGesture } from "../game/gestures";
import { gravureUrl } from "../game/slideGravure";
import type { Lang } from "../game/text";
import { FactLevel } from "./FactView";
import { LineIcon } from "./LineIcon";
import { QueueSheet } from "./QueueSheet";
import "./BuildQueue.css";

export function BuildQueue(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onUnqueue: () => void;
}) {
  const { state, lang } = props;
  const queue = state.buildQueue;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (open && queue.length === 0) setOpen(false);
  if (queue.length === 0) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="glyph-button build-queue"
        aria-haspopup="dialog"
        aria-label={queuedNames(state, lang)}
        data-testid="queue-open"
        onClick={() => {
          noteGesture("queueSheet");
          setOpen(true);
        }}
      >
        <LineIcon name="queue" />
        {queue.map(({ organelle, toLevel }, rank) => (
          <span key={rank} className="build-queue-round" data-testid="queue-round">
            <img src={gravureUrl(organelle)} alt="" draggable={false} />
            <FactLevel level={toLevel} />
          </span>
        ))}
      </button>
      {open && (
        <QueueSheet
          {...props}
          returnFocus={() => trigger.current}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
