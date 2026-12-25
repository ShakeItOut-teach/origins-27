import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { keepFocus } from "../game/dialogFocus";
import { noteGesture } from "../game/gestures";
import { hasLevelLegend, levelView } from "../game/levelButton";
import type { LevelOrder } from "../game/levelButton";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useLegend } from "../game/useLegend";
import { LevelHead } from "./LevelHead";
import { LevelNotes } from "./LevelNotes";
import { SheetHelp, SheetLegend, SheetWorks } from "./SlideParts";
import "./BuildingHead.css";

export function BuildingHead(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly help?: ReactNode;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang, id, help, onOrder } = props;
  const legend = useLegend("legendSheet", id);
  const root = useRef<HTMLDivElement>(null);
  const worked = useRef(false);
  useEffect(() => {
    if (!worked.current || root.current === null) return;
    worked.current = false;
    keepFocus(root.current, document);
  });
  if (!isVisible("buildSlots", state.tier)) return help;
  const view = levelView(state, id);
  const helped = help === undefined && hasLevelLegend(state, id, view);
  const onAct = (order: LevelOrder): void => {
    if (!onOrder(order)) return;
    noteGesture("levelFromPage");
    root.current?.focus({ preventScroll: true });
  };
  return (
    <div className="building-head" data-testid="building-arrival" ref={root} tabIndex={-1}>
      <LevelHead
        {...{ state, lang, id, view, onAct }}
        title={<p className="sheet-name">{translate(lang, `organelle.${id}.name`)}</p>}
        help={helped ? <SheetHelp legend={legend} lang={lang} /> : help}
      />
      {helped && <SheetLegend {...{ state, id, lang, legend }} />}
      <SheetWorks
        {...{ state, id, lang }}
        onOrder={(order) => {
          worked.current = onOrder(order);
        }}
      />
      <LevelNotes {...{ state, lang, id, view, onAct }} />
    </div>
  );
}
