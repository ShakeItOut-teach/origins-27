import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { useAgain } from "../game/guideAgain";
import { guideText } from "../game/guideText";
import { deviceShelf } from "../game/shelf";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { saveWelcome } from "../game/welcome";
import "./TutorialGuideShape.css";
import "./Guide.css";

const keep = (): void => {
  saveWelcome(deviceShelf(), "answered");
};

export function GuideAgain(props: {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly paused: boolean;
  readonly answer: (yes: boolean) => void;
}) {
  const { lang, state, paused, answer } = props;
  const isShown = useAgain({ state, paused, shown: keep });
  if (!isShown) return null;
  return (
    <aside
      className="guide is-band"
      aria-label={guideText(lang, "guide.name")}
      data-testid="guide-again"
    >
      <span className="guide-figure" aria-hidden="true" />
      <div className="guide-said">
        <p role="status">{guideText(lang, "guide.again")}</p>
      </div>
      <div className="guide-acts guide-answers">
        <button
          type="button"
          className="button button-quiet"
          data-testid="guide-again-no"
          onClick={() => {
            answer(false);
          }}
        >
          {translate(lang, "welcome.no")}
        </button>
        <button
          type="button"
          className="button"
          data-testid="guide-again-follow"
          onClick={() => {
            noteGesture("welcomeBack");
            answer(true);
          }}
        >
          {translate(lang, "welcome.follow")}
        </button>
      </div>
    </aside>
  );
}
