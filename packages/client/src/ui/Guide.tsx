import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import { useRef } from "react";
import { guideDesk } from "../game/guideDesk";
import { guideText } from "../game/guideText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuide } from "../game/useGuide";
import { useGuideShift } from "../game/guideShift";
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

export function Guide({ lang, onWords, left, ...input }: GuideProps) {
  const desk = guideDesk();
  const [shown, onRead] = useGuide({ ...input, desk });
  const box = useRef<HTMLElement>(null);
  useGuideShift(box, shown?.aim.waits !== undefined);
  if (shown === null) return null;
  const { aim, step, side, open, chapter, isBack } = shown;
  const see = (): void => {
    desk.see(step);
  };
  const words = aim.words === true ? ([false, true] as const) : [];
  const text = guideText(lang, aim.say, aim.fill);
  const isFigured = aim.at === null && aim.ok === undefined && words.length === 0;
  const leave = (
    <button
      type="button"
      className="button button-quiet"
      data-testid="guide-leave"
      onClick={() => {
        left(chapter);
        desk.stop();
      }}
    >
      {guideText(lang, "guide.leave")}
    </button>
  );
  return (
    <aside
      ref={box}
      className={`guide is-${side}`}
      aria-label={guideText(lang, "guide.name")}
      data-guide=""
      data-testid="guide"
      data-step={step}
    >
      {isFigured && <span className="guide-figure" aria-hidden="true" />}
      {aim.waits === undefined ? (
        <div className="guide-words">
          <p role="status" data-testid="guide-text">
            <GuideLine text={text} />
          </p>
          {words.length > 0 && (
            <div className="guide-acts" data-guide-go="">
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
                  <small>{translate(lang, "organelle.mitochondrion.name", real)}</small>
                </button>
              ))}
            </div>
          )}
          {aim.ok !== undefined && (
            <div className="guide-acts">
              <button
                type="button"
                className="button"
                data-testid="guide-ok"
                data-guide-go=""
                onClick={see}
              >
                {guideText(lang, aim.ok)}
              </button>
            </div>
          )}
          {open && <div className="guide-acts">{leave}</div>}
        </div>
      ) : (
        <GuideWait
          key={step}
          {...{ lang, desk, onRead, state: input.state, kind: aim.waits }}
          line={isBack ? guideText(lang, "guide.isBack") : text}
        >
          {open && leave}
        </GuideWait>
      )}
    </aside>
  );
}
