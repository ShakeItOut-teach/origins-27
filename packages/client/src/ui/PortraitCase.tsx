import { useEffect, useRef } from "react";
import type { PortraitChoice } from "../game/portraitChoice";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { OwnCell } from "../game/useOwnCell";
import { LineIcon } from "./LineIcon";
import { Portrait } from "./Portrait";

export function PortraitCase(props: {
  readonly choice: PortraitChoice;
  readonly lang: Lang;
  readonly cell: OwnCell;
  readonly named: boolean;
  readonly aimed: boolean;
  readonly onPick: () => void;
}) {
  const { choice, lang, cell, named, aimed } = props;
  const { id, look, chosen, gap } = choice;
  const locked = gap !== null;
  const name = translate(lang, choice.name);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (aimed) button.current?.scrollIntoView({ block: "nearest" });
  }, [aimed]);
  return (
    <button
      ref={button}
      type="button"
      className={`portrait-case${chosen ? " is-on" : ""}${aimed ? " is-aimed" : ""}`}
      aria-label={locked ? fillText(translate(lang, "portrait.locked"), { name }) : name}
      aria-pressed={chosen}
      data-testid={`portrait-choice-${id}`}
      onClick={props.onPick}
    >
      <span className="portrait-case-image">
        <Portrait {...look} {...cell} size="case" locked={locked} />
        {locked && (
          <span className="portrait-case-lock">
            <LineIcon name="lock" />
          </span>
        )}
      </span>
      {named && <span aria-hidden="true">{name}</span>}
    </button>
  );
}
