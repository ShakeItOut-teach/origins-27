import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { translate } from "../game/text";
import type { PassageWords } from "../game/passageText";
import { GlyphClose } from "./GlyphClose";
import "./Passage.css";

export function PassageFrame(props: {
  readonly words: PassageWords;
  readonly title: string;
  readonly testId: string;
  readonly busy?: boolean;
  readonly onClose: (() => void) | null;
  readonly children: ReactNode;
}) {
  const { words, title, testId, busy = false, onClose, children } = props;
  const titleId = useId();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus();
  }, []);
  return (
    <main className="passage-page" aria-labelledby={titleId} aria-busy={busy} data-testid={testId}>
      <div className="passage-body">
        <div className="passage-head">
          <h1 id={titleId} ref={head} tabIndex={-1}>
            {title}
          </h1>
          {onClose !== null && (
            <GlyphClose label={translate(words.lang, "action.close")} onClose={onClose} />
          )}
        </div>
        {children}
      </div>
    </main>
  );
}
