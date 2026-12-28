import { PASSAGE_CODE_LENGTH, isPassageCode } from "@o27/core";
import type { PassageTextKey } from "@o27/data";
import { useId, useState } from "react";
import type { CSSProperties } from "react";
import { pillButton } from "../game/buttonKind";
import type { PassageMove } from "../game/passageDesk";
import type { Refusal } from "../game/passageGive";
import { passageText } from "../game/passageText";
import type { PassageWords } from "../game/passageText";
import { translate } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { useReveal } from "../game/useReveal";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";

export function PassageType(props: {
  readonly words: PassageWords;
  readonly code: string;
  readonly refusal: Refusal | null;
  readonly waits: PassageMove | null;
  readonly onClose: () => void;
  readonly onSend: (code: string) => void;
}) {
  const { words, waits, onClose, onSend } = props;
  const busy = waits !== null;
  const [typed, setTyped] = useState(props.code);
  const [tried, setTried] = useState<string | null>(null);
  const said = typed === props.code ? props.refusal : null;
  const refusal = tried === typed ? "wrong" : said;
  const isShort = typed.length !== PASSAGE_CODE_LENGTH;
  const keyboard = useKeyboardRoom();
  const missing = useReveal<HTMLParagraphElement>(keyboard > 0 && isShort);
  const id = useId();
  const saidId = useId();
  const t = (key: PassageTextKey): string => passageText(words, key);
  return (
    <PassageFrame
      {...{ words, waits, onClose }}
      title={t("passage.type.title")}
      testId="passage-type"
    >
      <form
        className={`passage-form${keyboard > 0 ? " is-lifted" : ""}`}
        style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (isPassageCode(typed)) onSend(typed);
          else setTried(typed);
        }}
      >
        <p className="passage-text">{t("passage.type.text")}</p>
        <label className="passage-label" htmlFor={id}>
          {t("passage.type.label")}
        </label>
        <input
          id={id}
          className="field passage-field"
          inputMode="numeric"
          autoComplete="off"
          value={typed}
          aria-invalid={refusal !== null}
          aria-describedby={saidId}
          data-testid="passage-input"
          onChange={(event) => {
            setTyped(event.target.value.replace(/\D/g, ""));
          }}
        />
        <p
          id={saidId}
          role={refusal === null ? undefined : "alert"}
          className={`passage-said${refusal === null ? "" : " is-wrong"}`}
          data-testid="passage-said"
        >
          <LineIcon name="warning" size={20} />
          <span>{t(refusal === null ? "passage.type.warning" : `passage.type.${refusal}`)}</span>
        </p>
        <button
          type="submit"
          {...pillButton("main")}
          data-testid="passage-send"
          disabled={busy || isShort}
        >
          {waits === "look"
            ? t("passage.type.send.wait")
            : translate(words.lang, "action.continue")}
        </button>
        {isShort && (
          <p ref={missing} className="passage-soft" data-testid="passage-missing">
            {t("passage.type.missing")}
          </p>
        )}
      </form>
    </PassageFrame>
  );
}
