import { codeShown, codeSpelled } from "@o27/core";
import type { PassageTextKey } from "@o27/data";
import { useState } from "react";
import { pillButton } from "../game/buttonKind";
import { otherSide, passageText } from "../game/passageText";
import type { PassageWords } from "../game/passageText";
import { copyLink } from "../game/shareLink";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";
import { PassageSteps } from "./PassageSteps";

export function PassageCode(props: {
  readonly words: PassageWords;
  readonly code: string;
  readonly minutes: number;
  readonly isLost: boolean;
  readonly onClose: () => void;
}) {
  const { words, code, minutes, isLost, onClose } = props;
  const [copied, setCopied] = useState(false);
  const t = (key: PassageTextKey): string => passageText(words, key);
  const steps = [
    { text: `passage.code.${otherSide(words.side)}` },
    { text: "passage.code.path" },
    { text: "passage.code.return" },
  ] as const;
  return (
    <PassageFrame {...{ words, onClose }} title={t("passage.code.title")} testId="passage-code">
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
            void copyLink(navigator, code).then((outcome) => {
              setCopied(outcome === "copied");
            });
          }}
        >
          <LineIcon name="copy" size={20} />
          <span role="status">{t(copied ? "passage.code.copied" : "passage.code.copy")}</span>
        </button>
      </div>
    </PassageFrame>
  );
}
