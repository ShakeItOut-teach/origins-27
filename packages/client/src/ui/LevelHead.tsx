import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import type { ReactNode } from "react";
import type { LevelOrder, LevelView } from "../game/levelButton";
import type { Lang } from "../game/text";
import { LevelButton, LevelProgress } from "./LevelButton";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SheetLevel } from "./SheetLevel";
import "./LevelHead.css";

export function LevelHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly view: LevelView;
  readonly title: ReactNode;
  readonly help: ReactNode;
  readonly enter?: boolean;
  readonly onAct: (order: LevelOrder) => void;
  readonly children?: ReactNode;
}) {
  const { state, lang, id, view, onAct, enter } = props;
  const { running, step } = view;
  return (
    <div className="sheet-head">
      <span className="sheet-icon">
        <OrganelleGlyph id={id} />
      </span>
      <div>
        {props.title}
        {view.shown && <SheetLevel lang={lang} level={state.organelles[id]} />}
        {props.help}
      </div>
      {props.children}
      {running !== null && <LevelProgress {...{ running, lang, now: state.now }} />}
      {running === null && step !== null && (
        <LevelButton {...{ state, lang, step, onAct, enter: enter === true }} />
      )}
    </div>
  );
}
