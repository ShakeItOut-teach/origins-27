import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useRef } from "react";
import { queueShown, queuedNames } from "../game/buildQueue";
import { noteGesture } from "../game/gestures";
import { useKeptOpen } from "../game/keptOpen";
import { gravureUrl } from "../game/slideGravure";
import type { Lang } from "../game/text";
import { FactLevel } from "./FactView";
import { LineIcon } from "./LineIcon";
import { QueueSheet } from "./QueueSheet";
import "./BuildQueue.css";

export function BuildQueue(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang } = props;
  const queue = state.buildQueue;
  const [open, setOpen] = useKeptOpen<true>(queue.length > 0 || state.construction !== null);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      {queueShown(state) && (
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
      )}
      {open !== null && (
        <QueueSheet
          {...props}
          returnFocus={() => trigger.current}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </>
  );
}
