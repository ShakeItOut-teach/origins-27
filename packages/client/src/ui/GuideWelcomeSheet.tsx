import { useEffect, useRef } from "react";
import { noteGesture } from "../game/gestures";
import { useAnnounce } from "../game/screenBusy";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useSettled } from "../game/useSettled";
import { Dialog } from "./Dialog";
import "./TutorialGuideShape.css";
import "./GuideWelcomeSheet.css";

interface Props {
  readonly lang: Lang;
  readonly answer: () => void;
  readonly refuse: () => void;
}

export function GuideWelcomeSheet(props: Props) {
  const [phase] = useAnnounce("due");
  return phase === "shown" ? <Welcome {...props} /> : null;
}

function Welcome({ lang, answer, refuse }: Props) {
  const ready = useSettled("guide-welcome");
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
          if (ready()) answer();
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
                if (!ready()) return;
                refuse();
                answer();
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
                if (!ready()) return;
                noteGesture("welcomeFollow");
                answer();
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
