import type { ReactNode } from "react";
import { guideText } from "../game/guideText";
import type { Refusal } from "../game/guideRefusal";
import type { Lang } from "../game/text";

export function GuideSaid(props: {
  readonly lang: Lang;
  readonly refusal: Refusal;
  readonly children: ReactNode;
}) {
  const { refusal, lang } = props;
  const word = refusal.word === null ? null : guideText(lang, refusal.word);
  return (
    <div className={`guide-said${word === null ? "" : " is-refusing"}`}>
      {props.children}
      <span className="guide-refused" aria-hidden="true" data-testid="guide-refused">
        {word}
      </span>
      <span className="voice-only" role="status">
        {refusal.aloud && word}
      </span>
    </div>
  );
}
