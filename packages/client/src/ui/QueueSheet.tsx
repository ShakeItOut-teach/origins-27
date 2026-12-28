import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { queueLines, runningLine } from "../game/buildQueue";
import { queueLegend } from "../game/cellLegend";
import { noteGesture } from "../game/gestures";
import { shownNucleus } from "../game/nucleusMenu";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { BoostTools } from "./BoostTools";
import { Dialog } from "./Dialog";
import { FactView } from "./FactView";
import { GlyphClose } from "./GlyphClose";
import { LineIcon } from "./LineIcon";
import { ScreenLegend } from "./ScreenLegend";
import "./QueueSheet.css";

export function QueueSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
  readonly onClose: () => void;
  readonly returnFocus: () => HTMLElement | null;
}) {
  const { state, lang, onOrder, onClose } = props;
  const closeLabel = translate(lang, "action.close");
  const running = runningLine(state, lang);
  const boost = (order: Order): boolean => {
    const accepted = onOrder(order);
    if (accepted && order.type === "useBoost") noteGesture("queueBoost");
    return accepted;
  };
  return (
    <Dialog
      veilClassName="veil veil-bottom sheet-side queue-veil"
      className="sheet queue-sheet"
      testId="build-queue"
      close={{ label: closeLabel, onClose }}
      returnFocus={() => props.returnFocus() ?? shownNucleus(document)}
    >
      {(titleId) => (
        <>
          <div className="queue-sheet-head">
            <h2 className="voice-only" id={titleId}>
              {translate(lang, "queue.label")}
            </h2>
            <LineIcon name="queue" className="queue-sheet-title" />
            <ScreenLegend
              lang={lang}
              gesture="legendQueue"
              entries={() => queueLegend(state, lang)}
              testId="queue-legend"
            />
            <GlyphClose label={closeLabel} onClose={onClose} />
          </div>
          <ol className="queue-sheet-list" role="list">
            {running !== null && (
              <li
                className="queue-sheet-line queue-sheet-running"
                data-testid="build-queue-running"
              >
                <FactView fact={running.what} />
                <span className="queue-sheet-when">
                  <FactView fact={running.when[0]} />
                  <FactView fact={running.when[1]} />
                </span>
                <BoostTools {...{ state, lang }} target="construction" onOrder={boost} />
              </li>
            )}
            {queueLines(state, lang).map((line) => (
              <li key={line.key} className="queue-sheet-line" data-testid="build-queue-line">
                <span className="queue-sheet-rank" aria-hidden="true">
                  {line.rank}
                </span>
                <FactView fact={line.what} />
                <span className="queue-sheet-facts">
                  {line.costs.map((cost) => (
                    <FactView key={cost.label} fact={cost} />
                  ))}
                  <span className="queue-sheet-when">
                    <FactView fact={line.when[0]} />
                    <FactView fact={line.when[1]} />
                  </span>
                </span>
                {line.removeLabel !== null && (
                  <button
                    type="button"
                    className="glyph-button queue-sheet-remove"
                    aria-label={line.removeLabel}
                    data-testid="unqueue"
                    onClick={() => {
                      onOrder({ type: "unqueue" });
                    }}
                  >
                    <LineIcon name="remove" />
                  </button>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </Dialog>
  );
}
