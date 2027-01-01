import type { PlayerState } from "@o27/core";
import type { OwnCell } from "../game/ownCell";
import type { PortraitChoice } from "../game/portraitChoice";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReveal } from "../game/useReveal";
import { LineIcon } from "./LineIcon";
import { Portrait } from "./Portrait";
import { TrueCell } from "./TrueCell";

export function PortraitCase(props: {
  readonly choice: PortraitChoice;
  readonly lang: Lang;
  readonly cell: OwnCell;
  readonly own?: PlayerState | undefined;
  readonly named: boolean;
  readonly aimed: boolean;
  readonly onPick: () => void;
}) {
  const { choice, lang, cell, own, named, aimed } = props;
  const { id, look, chosen, gap } = choice;
  const locked = gap !== null;
  const name = translate(lang, choice.name);
  const button = useReveal<HTMLButtonElement>(aimed);
  return (
    <button
      ref={button}
      type="button"
      className={`glyph-button portrait-case${chosen ? " is-on" : ""}${aimed ? " is-aimed" : ""}`}
      aria-label={locked ? fillText(translate(lang, "portrait.locked"), { name }) : name}
      aria-pressed={chosen}
      data-testid={`portrait-choice-${id}`}
      onClick={props.onPick}
    >
      <span className="portrait-case-image">
        {own === undefined ? (
          <Portrait {...look} {...cell} size="case" locked={locked} />
        ) : (
          <TrueCell {...{ state: own, lang }} size="case" />
        )}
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
