import { useContext } from "react";
import { PageArrival, PageFrame } from "../game/pageFrame";

/**
 * L'en-tête d'une page d'atlas : le numéro de planche, le titre en Spectral gras, un double filet.
 * Les écrans de papier (rivaux, recherche) commencent tous ainsi (docs/identite/charte.md).
 */
export function PageHead(props: {
  /** « Planche III » : la place de la page dans l'atlas ; sans elle, celle de l'onglet ouvert. */
  readonly plate?: string;
  readonly title: string;
  /** Une phrase en italique sous le titre, si la page en a besoin. */
  readonly note?: string;
  /** L'identifiant du titre, quand la page s'y réfère (aria-labelledby). */
  readonly titleId?: string;
}) {
  const framed = useContext(PageFrame);
  const arrival = useContext(PageArrival);
  const plate = props.plate ?? framed;
  if (arrival !== null) {
    // Le bandeau d'arrivée tient la place du titre ; le titre reste lu à voix haute (ADR 0125).
    return (
      <>
        {arrival}
        <h2 className="arrival-band-heading" id={props.titleId}>
          {props.title}
        </h2>
        {props.note !== undefined && <p className="page-note">{props.note}</p>}
      </>
    );
  }
  return (
    <header className="page-head">
      {plate !== null && <p className="page-plate">{plate}</p>}
      <h2 className="page-title" id={props.titleId}>
        {props.title}
      </h2>
      {props.note !== undefined && <p className="page-note">{props.note}</p>}
    </header>
  );
}
