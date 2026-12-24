import { useState } from "react";
import type { TextKey, TutorialId } from "@o27/data";
import { noteGesture } from "../game/gestures";
import type { HelpTutorial } from "../game/help";
import { isCardless, tutorialText } from "../game/tutorial";
import { FoldButton } from "./FoldButton";

export function HelpTutorialRow(props: {
  readonly tutorial: HelpTutorial;
  readonly t: (key: TextKey) => string;
  readonly onStart: (id: TutorialId) => void;
}) {
  const { t } = props;
  const { id, done } = props.tutorial;
  const folds = done && isCardless(id);
  const [open, setOpen] = useState(false);
  const name = t(`tuto.${id}.title`);
  const answer = `help-know-${id}`;
  return (
    <li data-done={done}>
      <div className="help-tuto">
        <span className="help-mark" role="img" aria-label={t(done ? "help.done" : "help.notDone")}>
          {done ? t("help.signDone") : ""}
        </span>
        {folds ? (
          <FoldButton
            {...{ t, name, open, answer }}
            testId={`help-tuto-${id}`}
            onToggle={() => {
              if (!open) noteGesture("tutoReread");
              setOpen(!open);
            }}
          />
        ) : (
          <span className="help-tuto-name">{name}</span>
        )}
        <button
          type="button"
          className="help-go"
          data-testid={`help-go-${id}`}
          onClick={() => {
            props.onStart(id);
          }}
        >
          {t(done ? "help.replay" : "help.start")}
        </button>
      </div>
      {open && (
        <div id={answer} className="help-answer help-know" data-testid={answer}>
          <p>{tutorialText(t(`tuto.${id}.know`), t)}</p>
        </div>
      )}
    </li>
  );
}
