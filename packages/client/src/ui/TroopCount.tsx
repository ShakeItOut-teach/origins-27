import type { MouseEvent, RefObject } from "react";
import { addOne, cleanCount } from "../game/birthCount";
import type { Asked } from "../game/centrosomeView";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly lang: Lang;
  readonly asked: Asked;
  readonly max: number;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onAsked: (asked: Asked) => void;
}

export function keepKeyboard(event: MouseEvent): void {
  event.preventDefault();
}

export function TroopCount({ lang, asked, max, fieldRef, onAsked }: Props) {
  return (
    <div className="troop-count">
      <input
        ref={fieldRef}
        className="troop-count-field"
        type="text"
        inputMode="numeric"
        enterKeyHint="go"
        autoComplete="off"
        aria-label={translate(lang, "centro.lots")}
        data-testid="birth-count"
        value={asked.text}
        onChange={(event) => {
          onAsked({ text: cleanCount(event.target.value), by: "typed" });
        }}
        onClick={(event) => {
          event.currentTarget.select();
        }}
      />
      <button
        type="button"
        className="button button-small button-quiet"
        data-testid="count-one"
        onMouseDown={keepKeyboard}
        onClick={() => {
          onAsked({ text: addOne(asked.text), by: asked.by === "typed" ? "typed" : "one" });
        }}
      >
        {fillText(translate(lang, "centro.lot.add"), { n: 1 })}
      </button>
      {max > 0 && (
        <button
          type="button"
          className="button button-small button-quiet"
          aria-label={fillText(translate(lang, "centro.lot.maxVoice"), {
            n: formatCount(max, lang),
          })}
          data-testid="count-max"
          onMouseDown={keepKeyboard}
          onClick={() => {
            onAsked({ text: String(max), by: "max" });
          }}
        >
          {fillText(translate(lang, "centro.lot.max"), { n: formatCount(max, lang) })}
        </button>
      )}
    </div>
  );
}
