import type { PassageTextKey } from "@o27/data";
import { pillButton } from "../game/buttonKind";
import { codeShown, codeSpelled } from "../game/passageCode";
import { passageText } from "../game/passageText";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";
import { PassageSteps } from "./PassageSteps";

const WAYS = {
  app: ["passage.code.browser", "passage.code.path", "passage.code.return"],
  browser: ["passage.code.app", "passage.code.path", "passage.code.return"],
} as const satisfies Readonly<Record<string, readonly PassageTextKey[]>>;

export function PassageCode(props: {
  readonly lang: Lang;
  readonly code: string;
  readonly minutes: number;
  readonly at: keyof typeof WAYS;
  readonly onClose: (() => void) | null;
  readonly onCopy: () => void;
}) {
  const { lang, code, minutes, at, onClose, onCopy } = props;
  return (
    <PassageFrame
      {...{ lang, onClose }}
      title={passageText(lang, "passage.code.title")}
      testId="passage-code"
    >
      <div className="passage-code">
        <span className="passage-label">{passageText(lang, "passage.code.label")}</span>
        <strong className="passage-digits" aria-label={codeSpelled(code)}>
          {codeShown(code)}
        </strong>
        <span className="passage-soft">
          {passageText(lang, "passage.code.left", { n: minutes })}
        </span>
      </div>
      <PassageSteps lang={lang} steps={WAYS[at].map((text) => ({ text }))} />
      <div className="passage-acts">
        <button type="button" {...pillButton("main")} onClick={onCopy}>
          <LineIcon name="copy" size={20} />
          {passageText(lang, "passage.code.copy")}
        </button>
      </div>
    </PassageFrame>
  );
}
