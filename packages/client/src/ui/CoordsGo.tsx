import type { TextKey } from "@o27/data";
import { useState } from "react";
import type { Dispatch, SetStateAction, SubmitEvent } from "react";
import { MAX_LENGTH, coordsRefusal, readCoords } from "../game/coords";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { centerCamera } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import { LensGlyphButton } from "./LensGlyphButton";
import "./CoordsGo.css";

/**
 * « Aller à… » (la boussole, sans texte depuis l'ADR 0090) : on écrit des coordonnées, la carte
 * se centre dessus. La cellule ne bouge pas.
 */
export function CoordsGo(props: {
  readonly lang: Lang;
  /** Le cadrage de la carte, que « Aller à » centre sur la case écrite. */
  readonly onCamera: Dispatch<SetStateAction<WorldCamera>>;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState<"unreadable" | "outside" | null>(null);
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const reading = readCoords(text);
    if ("problem" in reading) {
      setWrong(reading.problem);
      return;
    }
    setWrong(null);
    noteGesture("goTo");
    props.onCamera((camera) => centerCamera(camera, reading.spot));
    setOpen(false);
  };
  return (
    <div className="coords-go">
      <LensGlyphButton
        glyph="goTo"
        name={t("action.goTo")}
        className="lens-pill-right coords-go-open"
        expanded={open}
        testId="coords-go-open"
        onClick={() => {
          setOpen((was) => !was);
          setWrong(null);
        }}
      />
      {open && (
        <form className="coords-go-form" data-testid="coords-go-form" onSubmit={submit}>
          <input
            className="coords-go-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            maxLength={MAX_LENGTH}
            aria-label={t("label.goTo")}
            aria-invalid={wrong !== null}
            placeholder={t("label.goTo")}
            value={text}
            data-testid="coords-go-input"
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <button type="submit" className="button coords-go-show" data-testid="coords-go-show">
            {t("action.showCoords")}
          </button>
          {wrong !== null && (
            <p className="coords-go-wrong" role="alert" data-testid="coords-go-wrong">
              {coordsRefusal(props.lang, wrong)}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
