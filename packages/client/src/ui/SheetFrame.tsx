import { useContext, useId } from "react";
import type { ReactNode } from "react";
import { PageFrame } from "../game/pageFrame";
import { SheetLead } from "../game/sheetLead";
import { Dialog } from "./Dialog";
import { PageHead } from "./PageHead";
import "./SheetFrame.css";

/**
 * Le cadre d'une fiche qui monte du bas de l'écran : un titre, une croix, un contenu. Dans un
 * onglet (ADR 0062), la même fiche devient une page d'atlas, sans croix ni voile : elle commence
 * par son contenu, son titre lu à voix haute seulement (ADR 0128).
 */
export function SheetFrame(props: {
  readonly title: string;
  readonly testId: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** Une classe de plus pour le voile : une fiche y dit sa place sur un écran large (G-16). */
  readonly veilClass?: string;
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
      veilClassName={`veil veil-bottom${props.veilClass === undefined ? "" : ` ${props.veilClass}`}`}
      className="sheet"
      testId={props.testId}
      close={{ label: props.closeLabel, onClose: props.onClose }}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{props.title}</h2>
            </div>
            <button
              type="button"
              className="close"
              aria-label={props.closeLabel}
              onClick={props.onClose}
            >
              ×
            </button>
          </div>
          {lead}
          {props.children}
        </>
      )}
    </Dialog>
  );
}
