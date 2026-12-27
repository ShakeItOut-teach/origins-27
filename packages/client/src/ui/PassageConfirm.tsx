import { pillButton } from "../game/buttonKind";
import { codeShown, codeSpelled } from "../game/passageCode";
import { passageText } from "../game/passageText";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";

export function PassageConfirm(props: {
  readonly lang: Lang;
  readonly code: string;
  readonly minutes: number;
  readonly onYes: () => void;
  readonly onNo: () => void;
}) {
  const { lang, code, minutes, onYes, onNo } = props;
  return (
    <PassageFrame
      {...{ lang }}
      title={passageText(lang, "passage.confirm.title")}
      testId="passage-confirm"
      onClose={onNo}
    >
      <strong className="passage-digits" aria-label={codeSpelled(code)}>
        {codeShown(code)}
      </strong>
      <p className="passage-text">{passageText(lang, "passage.confirm.text", { n: minutes })}</p>
      <p className="passage-said is-wrong">
        <LineIcon name="warning" size={20} />
        <span>{passageText(lang, "passage.confirm.after")}</span>
      </p>
      <div className="passage-acts">
        <button type="button" {...pillButton("main")} onClick={onYes}>
          {passageText(lang, "passage.confirm.yes")}
        </button>
        <button type="button" {...pillButton("quiet")} onClick={onNo}>
          {passageText(lang, "passage.confirm.no")}
        </button>
      </div>
    </PassageFrame>
  );
}
