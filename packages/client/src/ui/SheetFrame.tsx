import type { ReactNode } from "react";
import { Dialog } from "./Dialog";

/** Le cadre d'une fiche qui monte du bas de l'écran : un titre, une croix, un contenu. */
export function SheetFrame(props: {
  readonly title: string;
  readonly testId: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  return (
    <Dialog
      veilClassName="veil veil-bottom"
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
          {props.children}
        </>
      )}
    </Dialog>
  );
}
