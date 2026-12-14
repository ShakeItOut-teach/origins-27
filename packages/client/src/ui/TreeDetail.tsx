import type { ReactNode } from "react";
import "./TreeDetail.css";

interface Props {
  readonly title: string;
  /** L'étiquette du niveau (« 2/10 »), à côté du titre, ou rien. */
  readonly tag: string | null;
  readonly testId: string;
  readonly children: ReactNode;
  /**
   * Collée en bas de l'écran (par défaut, ADR 0085). Pas sous l'arbre militaire : les niveaux
   * des cellules filles, au-dessus, repoussent l'arbre ; collée, la fiche le cacherait en entier.
   */
  readonly pinned?: boolean;
}

/**
 * La fiche d'une seule recherche, sous l'arbre : son nom, son niveau, et ce que l'on en dit.
 * Elle change quand on touche un autre médaillon : le lecteur d'écran annonce son titre et son
 * niveau, pas le reste, où des chiffres bougent avec le temps (ce qui manque, l'attente).
 */
export function TreeDetail({ title, tag, testId, children, pinned = true }: Props) {
  return (
    <section className={`tree-detail${pinned ? " is-pinned" : ""}`} data-testid={testId}>
      <header className="tree-detail-head" aria-live="polite" aria-atomic="true">
        <h3 className="tree-detail-title">{title}</h3>
        {tag !== null && <span className="tree-detail-tag">{tag}</span>}
      </header>
      {children}
    </section>
  );
}
