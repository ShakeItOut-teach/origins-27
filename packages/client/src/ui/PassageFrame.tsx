import { useEffect, useEffectEvent, useId, useRef } from "react";
import type { ReactNode } from "react";
import { useBrowserBar } from "../game/browserBar";
import type { PassageMove } from "../game/passageDesk";
import { useBackKey } from "../game/useBackKey";
import { translate } from "../game/text";
import type { PassageWords } from "../game/passageText";
import { GlyphClose } from "./GlyphClose";
import { Voice } from "./Voice";
import "./Passage.css";

function useEscape(onClose: (() => void) | null): void {
  const closes = onClose !== null;
  const leave = useEffectEvent(() => onClose?.());
  useEffect(() => {
    if (!closes) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !event.isComposing) leave();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [closes]);
}

export function PassageFrame(props: {
  readonly words: PassageWords;
  readonly title: string;
  readonly testId: string;
  readonly waits: PassageMove | null;
  readonly onClose: (() => void) | null;
  readonly onBack?: () => void;
  readonly children: ReactNode;
}) {
  const { words, title, testId, waits, onClose, children } = props;
  const titleId = useId();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus();
  }, []);
  useBrowserBar("--night");
  useEscape(onClose);
  useBackKey(waits === null ? (props.onBack ?? onClose ?? undefined) : undefined);
  return (
    <main
      className="passage-page"
      aria-labelledby={titleId}
      aria-busy={waits !== null}
      data-testid={testId}
    >
      <div className="passage-body">
        <div className="passage-head">
          <h1 id={titleId} ref={head} tabIndex={-1}>
            {title}
          </h1>
          {onClose !== null && (
            <GlyphClose
              label={translate(words.lang, "action.close")}
              isWaiting={waits === "close"}
              onClose={onClose}
            />
          )}
        </div>
        {waits === "close" && <Voice>{translate(words.lang, "late.wait")}</Voice>}
        {children}
      </div>
    </main>
  );
}
