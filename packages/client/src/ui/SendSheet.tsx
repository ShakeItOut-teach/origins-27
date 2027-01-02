import type { Gesture } from "@o27/data";
import { useContext, useEffect, useId, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { LegendEntry } from "../game/facts";
import { SheetLead } from "../game/sheetLead";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { useLegend } from "../game/useLegend";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { IconLegend, LegendButton } from "./IconLegend";
import "./SendSheet.css";

export function SendSheet(props: {
  readonly lang: Lang;
  readonly testId: string;
  readonly gesture: Gesture;
  readonly title: ReactNode;
  readonly figure?: ReactNode;
  readonly facts: ReactNode;
  readonly entries: () => readonly LegendEntry[];
  readonly quick: ReactNode;
  readonly dock: ReactNode;
  readonly above?: string;
  readonly side?: boolean;
  readonly children: ReactNode;
  readonly onClose: () => void;
}) {
  const { lang, onClose, above } = props;
  const lead = useContext(SheetLead);
  const titleId = useId();
  const keyboard = useKeyboardRoom();
  const legend = useLegend(props.gesture);
  const scroll = useRef<HTMLDivElement>(null);
  const close = translate(lang, "action.close");

  useEffect(() => {
    const field = document.activeElement;
    if (keyboard > 0 && scroll.current?.contains(field) === true)
      field?.scrollIntoView({ block: "center" });
  }, [keyboard, above]);
  useEffect(() => {
    if (legend.open) scroll.current?.scrollTo({ top: 0 });
  }, [legend.open]);

  return (
    <Dialog
      veilClassName={
        props.side === true || lead !== null ? "veil veil-bottom sheet-side" : "veil veil-bottom"
      }
      className="sheet send-sheet"
      testId={props.testId}
      close={{ label: close, onClose }}
      titleId={titleId}
    >
      <div
        className={`send${keyboard > 0 ? " is-lifted" : ""}`}
        style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
      >
        <header className="send-head">
          {props.figure ?? lead}
          <div className="send-who">
            <h2 id={titleId}>{props.title}</h2>
            <p className="send-facts">{props.facts}</p>
          </div>
          <div className="send-corner">
            <LegendButton
              legend={legend}
              label={translate(lang, "legend.open")}
              testId="forecast-legend"
            />
            <GlyphClose label={close} onClose={onClose} />
          </div>
        </header>
        {props.quick}
        <div className="send-scroll" ref={scroll} data-testid="send-scroll">
          <IconLegend
            legend={legend}
            label={translate(lang, "legend.title")}
            entries={legend.open ? props.entries() : []}
          />
          {props.children}
        </div>
        <div className="send-dock" data-testid="send-dock">
          {props.dock}
        </div>
      </div>
    </Dialog>
  );
}
