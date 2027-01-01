import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { CSSProperties } from "react";
import { guideDesk } from "../game/guideDesk";
import { guideText } from "../game/guideText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuide } from "../game/useGuide";
import { GuideLine } from "./GuideLine";
import { GuideWait } from "./GuideWait";
import "./TutorialGuideShape.css";
import "./Guide.css";

export interface GuideProps {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly paused: boolean;
  readonly learned: (chapter: TutorialId) => void;
  readonly left: (chapter: TutorialId) => void;
  readonly onWords: (real: boolean) => void;
}

const WINDOW = "end";

export function Guide({ lang, onWords, left, ...input }: GuideProps) {
  const desk = guideDesk();
  const [shown, onRead] = useGuide({ ...input, desk });
  if (shown === null) return null;
  const { aim, step, open, chapter, lift } = shown;
  const see = (): void => {
    desk.see(step);
  };
  const words = aim.words === true ? ([false, true] as const) : [];
  const text = guideText(lang, aim.say, aim.fill);
  const waits = aim.waits === undefined ? "" : " is-wait";
  return (
    <aside
      className={`guide ${step === WINDOW ? "is-window" : "is-band"}${waits}`}
      aria-label={guideText(lang, "guide.name")}
      data-guide=""
      data-testid="guide"
      data-step={step}
    >
      {step !== WINDOW && <span className="guide-figure" aria-hidden="true" />}
      {aim.waits === undefined ? (
        <p role="status" data-testid="guide-text">
          <GuideLine text={text} />
        </p>
      ) : (
        <GuideWait
          key={step}
          {...{ lang, desk, onRead, state: input.state, kind: aim.waits, line: text }}
        />
      )}
      <div className="guide-acts" style={{ "--guide-lift": `${String(lift)}px` } as CSSProperties}>
        {words.length > 0 && (
          <div className="guide-words" data-guide-go="">
            {words.map((real) => (
              <button
                key={String(real)}
                type="button"
                className="button button-quiet guide-word"
                data-testid={real ? "guide-words-real" : "guide-words-simple"}
                onClick={() => {
                  onWords(real);
                  see();
                }}
              >
                {guideText(lang, real ? "guide.namesReal" : "guide.namesSimple")}
                <small>
                  <GuideLine
                    text={`[${translate(lang, "organelle.mitochondrion.name", real)}|mitochondrion]`}
                  />
                </small>
              </button>
            ))}
          </div>
        )}
        {aim.ok !== undefined && (
          <button
            type="button"
            className="button"
            data-testid="guide-ok"
            data-guide-go=""
            onClick={see}
          >
            {guideText(lang, aim.ok)}
          </button>
        )}
        {open && (
          <button
            type="button"
            className="button button-quiet guide-leave"
            data-testid="guide-leave"
            onClick={() => {
              left(chapter);
              desk.stop();
            }}
          >
            {guideText(lang, "guide.leave")}
          </button>
        )}
      </div>
    </aside>
  );
}
