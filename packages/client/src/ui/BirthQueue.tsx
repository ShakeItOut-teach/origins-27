import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { birthLines } from "../game/centrosome";
import type { BirthLine } from "../game/centrosome";
import { centrosomeText } from "../game/centrosomeText";
import { noteGesture } from "../game/gestures";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { undoOrder } from "../game/undo";
import { LineIcon } from "./LineIcon";
import { TroopIcon } from "./icons";
import { UndoButton } from "./UndoButton";
import "./BirthQueue.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

function lotVoice(line: BirthLine, lang: Lang): string {
  return fillText(centrosomeText(lang, "centro.born.voice"), {
    ...line.holes,
    n: formatCount(line.count, lang),
    troop: centrosomeText(lang, `troop.${line.troop}.name`),
  });
}

function Lot({ line, lang }: { readonly line: BirthLine; readonly lang: Lang }) {
  const n = formatShortCount(line.count, lang);
  return (
    <span className="birth-lot" role="img" aria-label={lotVoice(line, lang)}>
      <TroopIcon id={line.troop} size={24} />
      {fillText(centrosomeText(lang, "centro.born.lot"), { n })}
    </span>
  );
}

export function BirthQueue(
  props: Props & {
    readonly open: boolean;
    readonly onOpen: (open: boolean) => void;
    readonly onOrder: (order: Order) => void;
  },
) {
  const { state, lang, open, onOpen, onOrder } = props;
  const lines = birthLines(state, lang);
  const last = lines.at(-1);
  const undoable = undoOrder(state, "training") !== null;
  const shown = undoable && last !== undefined ? [last, ...lines.slice(0, -1)] : lines;
  return (
    <div className="births" data-testid={last === undefined ? undefined : "training"}>
      {last !== undefined && (
        <button
          type="button"
          className="births-line"
          aria-expanded={open}
          aria-controls={open ? "births-list" : undefined}
          data-testid="births-line"
          onClick={() => {
            if (!open) noteGesture("birthsOpen");
            onOpen(!open);
          }}
        >
          <span className="births-lots">
            {shown.map((line, index) => (
              <Lot key={index} {...{ line, lang }} />
            ))}
          </span>
          {!undoable && (
            <span className="births-left">
              <LineIcon name="time" size={20} />
              {last.holes.d}
            </span>
          )}
          <LineIcon name="unfold" size={20} className="births-mark" />
        </button>
      )}
      <UndoButton {...{ state, lang, onOrder }} target="training" />
    </div>
  );
}

export function BirthList({ state, lang }: Props) {
  return (
    <ol
      className="birth-list"
      id="births-list"
      aria-label={centrosomeText(lang, "centro.born.title")}
      data-testid="births-list"
    >
      {birthLines(state, lang).map((line, index) => (
        <li
          key={index}
          aria-current={line.running ? "true" : undefined}
          data-testid={`birth-${String(index)}`}
        >
          <Lot {...{ line, lang }} />
          <span className="birth-left" aria-hidden="true">
            {fillText(centrosomeText(lang, "centro.born.left"), line.holes)}
          </span>
        </li>
      ))}
    </ol>
  );
}
