import { useContext } from "react";
import { PageArrival } from "../game/pageFrame";

/**
 * Le titre d'une page d'onglet : lu à voix haute seulement, il donne son nom à la page. À l'écran,
 * la page commence par son contenu : la rangée des rubriques dit déjà où l'on est (ADR 0128,
 * demande du propriétaire du 15/12/2026 : « Quelle terrible optimisation des espaces. »). En
 * arrivant d'un bâtiment touché, son bandeau se pose à cette place, en haut de la page (ADR 0125).
 */
export function PageHead(props: {
  readonly title: string;
  /** L'identifiant du titre, quand la page s'y réfère (aria-labelledby). */
  readonly titleId?: string;
}) {
  const arrival = useContext(PageArrival);
  return (
    <>
      {arrival}
      <h2 className="page-title" id={props.titleId} data-testid="page-title">
        {props.title}
      </h2>
    </>
  );
}
