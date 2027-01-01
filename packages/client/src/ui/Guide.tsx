import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import { guideDesk } from "../game/guideDesk";
import { guideParts, guideText } from "../game/guideText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useGuide } from "../game/useGuide";
import "./TutorialGuideShape.css";
import "./Guide.css";

export interface GuideProps {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly paused: boolean;
  readonly clock: () => number;
  readonly learned: (chapter: TutorialId) => void;
  readonly left: (chapter: TutorialId) => void;
  readonly onWords: (real: boolean) => void;
}

export function Guide({ lang, onWords, left, ...input }: GuideProps) {
  const desk = guideDesk();
  const shown = useGuide({ ...input, desk });
  if (shown === null) return null;
  const { aim, step, side, open, chapter } = shown;
  const see = (): void => {
    desk.see(step);
  };
  const words = aim.words === true ? ([false, true] as const) : [];
  const text = guideText(lang, aim.say, aim.fill);
  return (
    <aside
      className={`guide is-${side}`}
      aria-label={guideText(lang, "guide.name")}
      data-guide=""
      data-testid="guide"
      data-step={step}
    >
      {aim.at === null && <span className="guide-figure" aria-hidden="true" />}
      <div className="guide-words">
        <p role={aim.waits === true ? undefined : "status"} data-testid="guide-text">
          {guideParts(text).map((part) =>
            part.strong ? <strong key={part.text}>{part.text}</strong> : part.text,
          )}
        </p>
        {(aim.ok !== undefined || words.length > 0 || open) && (
          <div className="guide-acts">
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
            {aim.ok !== undefined && (
              <button type="button" className="button" data-testid="guide-ok" onClick={see}>
                {guideText(lang, aim.ok)}
              </button>
            )}
            {open && (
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
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
