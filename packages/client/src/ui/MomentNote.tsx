import type { ReactNode } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { GlyphClose } from "./GlyphClose";
import "./MomentNote.css";

/**
 * Une note du moment (un recrutement, un concours fini, une proie rentrée, une perte, une
 * recherche achevée…) : son titre, ce qu'elle dit, la croix ronde au trait qui la referme (G-17).
 * Bordée de vert quand la nouvelle est bonne. Rangée avec les autres dans `.notes` (App.tsx), qui
 * flotte sur la Cellule (ui/Notes.css, ADR 0149).
 */
export function MomentNote(props: {
  readonly lang: Lang;
  readonly testId: string;
  readonly good: boolean;
  readonly title: ReactNode;
  readonly children: ReactNode;
  readonly onClose: () => void;
}) {
  return (
    <div
      className={props.good ? "loss is-good" : "loss"}
      aria-atomic="true"
      data-testid={props.testId}
    >
      <strong>{props.title}</strong>
      {props.children}
      <GlyphClose label={translate(props.lang, "action.close")} onClose={props.onClose} />
    </div>
  );
}
