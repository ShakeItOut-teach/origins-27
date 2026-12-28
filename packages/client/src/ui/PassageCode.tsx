import { codeShown, codeSpelled } from "@o27/core";
import type { PassageTextKey } from "@o27/data";
import { pillButton } from "../game/buttonKind";
import type { PassageMove } from "../game/passageDesk";
import { otherSide, passageText } from "../game/passageText";
import type { PassageWords } from "../game/passageText";
import { copyLink } from "../game/shareLink";
import { useCopied } from "../game/useCopied";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";
import { PassageSteps } from "./PassageSteps";
import { Voice } from "./Voice";

export function PassageCode(props: {
  readonly words: PassageWords;
  readonly code: string;
  readonly minutes: number;
  readonly isLost: boolean;
  readonly waits: PassageMove | null;
  readonly onClose: () => void;
}) {
  const { words, code, minutes, isLost, waits, onClose } = props;
  const [copy, setCopy] = useCopied();
  const isCopied = copy === "copied";
  const t = (key: PassageTextKey): string => passageText(words, key);
  const steps = [
    { text: `passage.code.${otherSide(words.side)}` },
    { text: "passage.code.path" },
    { text: "passage.code.return" },
  ] as const;
  return (
    <PassageFrame
      {...{ words, waits, onClose }}
      title={t("passage.code.title")}
      testId="passage-code"
    >
      <div className="passage-code">
        <span className="passage-label">{t("passage.code.label")}</span>
        <strong
          className="passage-digits"
          aria-label={codeSpelled(code)}
          data-testid="passage-digits"
        >
          {codeShown(code)}
        </strong>
        <span className="passage-soft" role={isLost ? "alert" : undefined}>
          {isLost ? t("passage.lost") : passageText(words, "passage.code.left", { n: minutes })}
        </span>
      </div>
      <PassageSteps {...{ words, steps }} />
      <div className="passage-acts">
        <button
          type="button"
          {...pillButton("main")}
          data-testid="passage-copy"
          onClick={() => {
            void copyLink(navigator, code).then(setCopy);
          }}
        >
          <LineIcon name={isCopied ? "done" : "copy"} size={20} />
          {t(isCopied ? "passage.code.copied" : "passage.code.copy")}
        </button>
        {isCopied && <Voice>{t("passage.code.copied")}</Voice>}
        {copy === "refused" && (
          <p className="passage-said is-wrong" role="alert" data-testid="passage-copy-refused">
            {t("passage.code.copyFailed")}
          </p>
        )}
      </div>
    </PassageFrame>
  );
}
