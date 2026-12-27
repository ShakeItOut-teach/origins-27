import { shownName, speciesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { mayRename, nameText } from "../game/naming";
import type { Lang } from "../game/text";
import type { Naming } from "../game/useNaming";
import { GlyphButton } from "./GlyphButton";
import { LineIcon } from "./LineIcon";
import "./NameHead.css";

export function NameHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly naming: Naming;
}) {
  const { state, lang, naming } = props;
  const head = useRef<HTMLDivElement>(null);
  const takeFocus = useEffectEvent(naming.takeFocus);
  useLayoutEffect(() => {
    if (!takeFocus()) return;
    (head.current?.querySelector("button") ?? head.current)?.focus({ preventScroll: true });
  }, []);
  const name = shownName(state);
  const species = speciesOf(state).name;
  const isChosen = name !== species;
  return (
    <div className="name-head" ref={head} tabIndex={-1} data-testid="name-head">
      <div className="name-words">
        <h3 className={`name-own${isChosen ? "" : " is-species"}`}>{name}</h3>
        {isChosen && <p className="name-species">{species}</p>}
      </div>
      {mayRename(naming.view, state.now) && !naming.isSending && (
        <GlyphButton
          name={nameText(lang, "name.edit")}
          className="name-edit"
          testId="name-edit"
          onClick={() => {
            naming.write(isChosen ? name : "");
          }}
        >
          <LineIcon name="edit" />
        </GlyphButton>
      )}
    </div>
  );
}
