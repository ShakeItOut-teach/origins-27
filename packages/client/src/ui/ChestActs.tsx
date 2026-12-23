import type { RefObject } from "react";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";

export function ChestActs(props: {
  readonly lang: Lang;
  readonly waiting: number;
  readonly main: RefObject<HTMLButtonElement | null>;
  readonly onNext: () => void;
  readonly onClose: () => void;
}) {
  const { lang, waiting, main } = props;
  const more = waiting > 0;
  return (
    <div className="chest-acts">
      {more && (
        <button
          ref={main}
          type="button"
          className="button"
          data-testid="chest-next"
          onClick={props.onNext}
        >
          {fillText(translate(lang, "action.nextChest"), { n: waiting })}
        </button>
      )}
      <button
        ref={more ? undefined : main}
        type="button"
        className={`button${more ? " button-quiet" : ""}`}
        data-testid="chest-close"
        onClick={props.onClose}
      >
        {translate(lang, "action.continue")}
      </button>
    </div>
  );
}
