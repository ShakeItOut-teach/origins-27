import type { PlayerState } from "@o27/core";
import { queueLines } from "../game/buildQueue";
import { queueLegend } from "../game/cellLegend";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import { Dialog } from "./Dialog";
import { FactView } from "./FactView";
import { GlyphClose } from "./GlyphClose";
import { LineIcon } from "./LineIcon";
import { ScreenLegend } from "./ScreenLegend";
import "./QueueSheet.css";

export function QueueSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onUnqueue: () => void;
  readonly onClose: () => void;
  readonly returnFocus: () => HTMLElement | null;
}) {
  const { state, lang, onClose } = props;
  const closeLabel = translate(lang, "action.close");
  return (
    <Dialog
      veilClassName="veil veil-bottom sheet-side queue-veil"
      className="sheet sheet-tall queue-sheet"
      testId="build-queue"
      close={{ label: closeLabel, onClose }}
      returnFocus={() =>
        props.returnFocus() ??
        document.querySelector<HTMLElement>('[data-testid="table-nucleus"]') ??
        document.querySelector<HTMLElement>(MARK_SELECTORS.slotNucleus)
      }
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
                    onClick={props.onUnqueue}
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
