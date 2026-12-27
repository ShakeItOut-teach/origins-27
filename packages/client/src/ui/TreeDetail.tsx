import type { ReactNode } from "react";
import "./TreeDetail.css";

export interface TreeHelp {
  readonly button: ReactNode;
  readonly panel: ReactNode;
}

interface Props {
  readonly title: string;
  /** L'étiquette du niveau (« 2/10 »), à côté du titre, ou rien. */
  readonly tag: string | null;
  readonly testId: string;
  /** Posée dans la page au lieu d'être collée en bas (la grille des gènes, ADR 0112). */
  readonly still?: boolean;
  readonly help?: TreeHelp | null;
  readonly children: ReactNode;
}

/**
 * La fiche d'une seule recherche, sous l'arbre : son nom, son niveau, et ce que l'on en dit.
 * Elle change quand on touche un autre médaillon : le lecteur d'écran annonce son titre et son
 * niveau, pas le reste, où des chiffres bougent avec le temps (ce qui manque, l'attente).
 */
export function TreeDetail({ title, tag, testId, still = false, help = null, children }: Props) {
  return (
    <section className={still ? "tree-detail is-still" : "tree-detail"} data-testid={testId}>
      <div className="tree-detail-top">
        <header className="tree-detail-head" aria-live="polite" aria-atomic="true">
          <h3 className="tree-detail-title">{title}</h3>
          {tag !== null && <span className="tree-detail-tag">{tag}</span>}
        </header>
        {help?.button}
      </div>
      {help?.panel}
      {children}
    </section>
  );
}
