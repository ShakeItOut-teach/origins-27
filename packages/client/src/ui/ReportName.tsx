import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useContext, useEffect, useRef } from "react";
import { reportEndText, reportText, useNameReport } from "../game/nameReport";
import { NameReports } from "../game/reportDesk";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import "./ReportName.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: number;
  readonly isAway?: boolean;
}

function chosenName(state: PlayerState, slot: number): string | null {
  if (slot === state.slot || !isVisible("friends", state.tier)) return null;
  const card = humansBySlot(state).get(slot);
  return card?.species === undefined ? null : card.name;
}

export function ReportName({ state, lang, slot, isAway = false }: Props) {
  const desk = useContext(NameReports);
  const name = chosenName(state, slot);
  const { isSending, shown, send } = useNameReport(desk, slot, name);
  const end = shown?.end ?? null;
  const said = useRef<HTMLParagraphElement>(null);
  const isOver = end === "done" || end === "gone";
  useEffect(() => {
    if (isOver) said.current?.focus({ preventScroll: true });
  }, [isOver]);
  if (desk === null || isAway || (name === null && shown === null)) return null;
  return (
    <div className="report-name" data-testid="report-name">
      {!isOver && name !== null && (
        <button
          type="button"
          className="link-button"
          aria-disabled={isSending}
          data-testid="report-name-send"
          onClick={() => {
            send(name);
          }}
        >
          {reportText(lang, isSending ? "nameReport.wait" : "nameReport.ask")}
        </button>
      )}
      <p
        ref={said}
        className={isOver ? "is-over" : end === "failed" ? "is-failed" : undefined}
        role="status"
        tabIndex={-1}
        data-testid="report-name-said"
      >
        {end !== null && reportEndText(lang, end)}
      </p>
    </div>
  );
}
