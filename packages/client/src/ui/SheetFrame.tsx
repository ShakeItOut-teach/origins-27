import { useContext, useId } from "react";
import type { ReactNode } from "react";
import { PageFrame } from "../game/pageFrame";
import { SheetLead } from "../game/sheetLead";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { PageHead } from "./PageHead";
import "./SheetFrame.css";

/**
 * Le cadre d'une fiche qui monte du bas de l'écran : un titre, la croix ronde au trait (G-17), un contenu. Dans un
 * onglet (ADR 0062), la même fiche devient une page d'atlas, sans croix ni voile : elle commence
 * par son contenu, son titre lu à voix haute seulement (ADR 0128).
 */
export function SheetFrame(props: {
  readonly title: string;
  readonly under?: ReactNode;
  readonly testId: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** Une classe de plus pour le voile : une fiche y dit sa place sur un écran large (G-16). */
  readonly veilClass?: string;
  /** Posée à droite sur un écran large (G-16) ; une fiche ouverte depuis la carte l'est toujours. */
  readonly side?: boolean;
  readonly returnFocus?: () => HTMLElement | null;
}) {
  const inTab = useContext(PageFrame);
  const lead = useContext(SheetLead);
  const pageTitle = useId();
  if (inTab) {
    return (
      <section className="tab-page" data-testid={props.testId} aria-labelledby={pageTitle}>
        <PageHead title={props.title} titleId={pageTitle} />
        {props.children}
      </section>
    );
  }
  return (
    <Dialog
      veilClassName={[
        "veil veil-bottom",
        props.side === true || lead !== null ? "sheet-side" : null,
        props.veilClass ?? null,
      ]
        .filter((part) => part !== null)
        .join(" ")}
      className="sheet"
      testId={props.testId}
      close={{ label: props.closeLabel, onClose: props.onClose }}
      returnFocus={props.returnFocus}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{props.title}</h2>
              {props.under}
            </div>
            <GlyphClose label={props.closeLabel} onClose={props.onClose} />
          </div>
          {lead}
          {props.children}
        </>
      )}
    </Dialog>
  );
}
