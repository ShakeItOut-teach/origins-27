import { useEffect, useRef } from "react";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { WelcomeAnswer } from "../game/welcome";
import { Dialog } from "./Dialog";
import "./GuideWelcomeSheet.css";

export function GuideWelcomeSheet(props: {
  readonly lang: Lang;
  readonly answer: (answer: WelcomeAnswer) => void;
  readonly refuse: () => void;
}) {
  const { lang, answer, refuse } = props;
  const follow = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    noteGesture("welcomeSeen");
  }, []);
  return (
    <Dialog
      veilClassName="veil guide-welcome-veil"
      className="note guide-welcome"
      testId="guide-welcome"
      initialFocus={follow}
      close={{
        label: translate(lang, "action.close"),
        onClose: () => {
          answer("closed");
        },
      }}
      described
    >
      {(titleId, textId) => (
        <>
          <span className="guide-welcome-figure" aria-hidden="true" />
          <h2 id={titleId} className="guide-welcome-text">
            {translate(lang, "welcome.chests")}
          </h2>
          <p id={textId} className="guide-welcome-text">
            {translate(lang, "welcome.guide")}
          </p>
          <div className="guide-welcome-answers">
            <button
              type="button"
              className="button button-quiet"
              data-testid="guide-welcome-no"
              onClick={() => {
                refuse();
                answer("declined");
              }}
            >
              {translate(lang, "welcome.no")}
            </button>
            <button
              ref={follow}
              type="button"
              className="button"
              data-testid="guide-welcome-follow"
              onClick={() => {
                noteGesture("welcomeFollow");
                answer("followed");
              }}
            >
              {translate(lang, "welcome.follow")}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
