import type { OceanCell } from "@o27/core";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { MAX_LENGTH, coordsHint, coordsRefusal, readCoords } from "../game/coords";
import { noteGesture } from "../game/gestures";
import { refocus } from "../game/refocus";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { LineIcon } from "./LineIcon";

export function CutGoTo(props: { readonly lang: Lang; readonly onGo: (spot: OceanCell) => void }) {
  const t = translate.bind(null, props.lang);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState<"unreadable" | "outside" | null>(null);
  useBackKey(() => {
    setOpen(false);
    refocus('[data-testid="coords-go-open"]', { preventScroll: true });
  }, Number(open));
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const reading = readCoords(text);
    if ("problem" in reading) {
      setWrong(reading.problem);
      return;
    }
    setWrong(null);
    noteGesture("goTo");
    props.onGo(reading.spot);
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className="button button-quiet cut-action"
        aria-expanded={open}
        data-testid="coords-go-open"
        onClick={() => {
          setOpen(!open);
          setWrong(null);
        }}
      >
        <LineIcon name="goto" />
        {t("action.goTo")}
      </button>
      {open && (
        <form className="cut-goto-form" data-testid="coords-go-form" onSubmit={submit}>
          <input
            className="cut-goto-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            maxLength={MAX_LENGTH}
            aria-label={t("label.goTo")}
            aria-invalid={wrong !== null}
            placeholder={t("cut.coordsExample")}
            value={text}
            data-testid="coords-go-input"
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <button
            type="submit"
            className="glyph-button glyph-round"
            aria-label={t("action.showCoords")}
            data-testid="coords-go-show"
          >
            <LineIcon name="goto" />
          </button>
          {wrong !== null && <GoToWrong lang={props.lang} wrong={wrong} />}
        </form>
      )}
    </>
  );
}

/**
 * Le refus d'« Aller à » : la phrase, qui dit ce qui manque, à voix haute (G-38) ; à l'écran,
 * l'alerte et ce qu'il faut écrire : l'exemple à recopier, ou les distances permises.
 */
export function GoToWrong(props: {
  readonly lang: Lang;
  readonly wrong: "unreadable" | "outside";
}) {
  return (
    <p className="cut-goto-wrong" role="alert" data-testid="coords-go-wrong">
      <span className="voice-only">{coordsRefusal(props.lang, props.wrong)}</span>
      <LineIcon name="alert" size={20} />
      <span aria-hidden="true">{coordsHint(props.lang, props.wrong)}</span>
    </p>
  );
}
