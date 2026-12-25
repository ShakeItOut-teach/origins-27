import { useContext } from "react";
import type { ReactNode } from "react";
import { PageArrival } from "../game/pageFrame";

export function PageHead(props: {
  readonly title: string;
  /** L'identifiant du titre, quand la page s'y réfère (aria-labelledby). */
  readonly titleId?: string;
  readonly help?: ReactNode;
}) {
  const arrival = useContext(PageArrival);
  return (
    <>
      {arrival === null ? props.help : arrival.head(props.help)}
      <h2 className="page-title" id={props.titleId} data-testid="page-title">
        {props.title}
      </h2>
    </>
  );
}
