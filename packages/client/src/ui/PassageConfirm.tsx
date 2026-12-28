import { codeShown, codeSpelled } from "@o27/core";
import { pillButton } from "../game/buttonKind";
import type { PassageMove } from "../game/passageDesk";
import { passageText } from "../game/passageText";
import type { PassageWords } from "../game/passageText";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";

export function PassageConfirm(props: {
  readonly words: PassageWords;
  readonly code: string;
  readonly minutes: number;
  readonly waits: PassageMove | null;
  readonly onYes: () => void;
  readonly onNo: () => void;
}) {
  const { words, code, minutes, waits, onYes, onNo } = props;
  const busy = waits !== null;
  const when = passageText(words, `passage.confirm.${minutes < 1 ? "now" : "ago"}`, { n: minutes });
  return (
    <PassageFrame
      {...{ words, waits }}
      title={passageText(words, "passage.confirm.title")}
      testId="passage-confirm"
      onClose={onNo}
    >
      <strong className="passage-digits" aria-label={codeSpelled(code)}>
        {codeShown(code)}
      </strong>
      <p className="passage-text">{passageText(words, "passage.confirm.text", { when })}</p>
      <p className="passage-said is-wrong">
        <LineIcon name="warning" size={20} />
        <span>{passageText(words, "passage.confirm.after")}</span>
      </p>
      <div className="passage-acts">
        <button
          type="button"
          {...pillButton("main")}
          disabled={busy}
          data-testid="passage-yes"
          onClick={onYes}
        >
          {passageText(words, `passage.confirm.yes${waits === "give" ? ".wait" : ""}`)}
        </button>
        <button
          type="button"
          {...pillButton("quiet")}
          disabled={busy}
          data-testid="passage-no"
          onClick={onNo}
        >
          {passageText(words, "passage.confirm.no")}
        </button>
      </div>
    </PassageFrame>
  );
}
