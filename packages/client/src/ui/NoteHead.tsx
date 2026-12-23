import type { ReactNode } from "react";
import { GlyphClose } from "./GlyphClose";
import "./NoteHead.css";

export function NoteHead(props: {
  readonly closeLabel: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  return (
    <div className="note-head">
      {props.children}
      <GlyphClose label={props.closeLabel} onClose={props.onClose} />
    </div>
  );
}
