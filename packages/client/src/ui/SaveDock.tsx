import { keepKeyboard } from "../game/keyboardRoom";
import { formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

export function SaveDock(props: {
  readonly lang: Lang;
  readonly count: number;
  readonly label: string;
  readonly note?: string;
  readonly testId: string;
  readonly onSave: () => void;
}) {
  return (
    <>
      {props.note !== undefined && <p className="send-note">{props.note}</p>}
      <div className="send-actions">
        <div className="send-side">
          <button
            type="button"
            className="button send-go"
            data-testid={props.testId}
            onMouseDown={keepKeyboard}
            onClick={props.onSave}
          >
            {props.label}
            <LineIcon name="cells" size={20} />
            <b>{formatShortCount(props.count, props.lang)}</b>
          </button>
        </div>
      </div>
    </>
  );
}
