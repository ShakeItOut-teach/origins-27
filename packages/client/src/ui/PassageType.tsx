import { useId, useState } from "react";
import type { CSSProperties } from "react";
import { pillButton } from "../game/buttonKind";
import { PASSAGE_CODE_LENGTH, codeDigits, codeShown, isPassageCode } from "../game/passageCode";
import { passageText } from "../game/passageText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { LineIcon } from "./LineIcon";
import { PassageFrame } from "./PassageFrame";

export type PassageRefusal = "wrong" | "expired" | "tooMany";

const REFUSALS = {
  wrong: "passage.type.wrong",
  expired: "passage.type.expired",
  tooMany: "passage.type.tooMany",
} as const satisfies Readonly<Record<PassageRefusal, string>>;

export function PassageType(props: {
  readonly lang: Lang;
  readonly typed?: string;
  readonly refusal?: PassageRefusal | null;
  readonly onClose: () => void;
  readonly onSend: (code: string) => void;
}) {
  const { lang, onClose, onSend } = props;
  const [typed, setTyped] = useState(props.typed ?? "");
  const [refusal, setRefusal] = useState(props.refusal ?? null);
  const keyboard = useKeyboardRoom();
  const id = useId();
  const said = useId();
  return (
    <PassageFrame
      {...{ lang, onClose }}
      title={passageText(lang, "passage.type.title")}
      testId="passage-type"
    >
      <form
        className={`passage-form${keyboard > 0 ? " is-lifted" : ""}`}
        style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (isPassageCode(typed)) onSend(codeDigits(typed));
          else setRefusal("wrong");
        }}
      >
        <p className="passage-text">{passageText(lang, "passage.type.text")}</p>
        <label className="passage-label" htmlFor={id}>
          {passageText(lang, "passage.type.label")}
        </label>
        <input
          id={id}
          className="field passage-field"
          inputMode="numeric"
          autoComplete="off"
          value={codeShown(typed)}
          aria-invalid={refusal !== null}
          aria-describedby={said}
          data-testid="passage-input"
          onChange={(event) => {
            setTyped(codeDigits(event.target.value));
            setRefusal(null);
          }}
        />
        <p
          id={said}
          role={refusal === null ? undefined : "alert"}
          className={`passage-said${refusal === null ? "" : " is-wrong"}`}
        >
          <LineIcon name="warning" size={20} />
          <span>
            {passageText(lang, refusal === null ? "passage.type.warning" : REFUSALS[refusal])}
          </span>
        </p>
        <button
          type="submit"
          {...pillButton("main")}
          disabled={codeDigits(typed).length < PASSAGE_CODE_LENGTH || refusal === "tooMany"}
        >
          {translate(lang, "action.continue")}
        </button>
      </form>
    </PassageFrame>
  );
}
