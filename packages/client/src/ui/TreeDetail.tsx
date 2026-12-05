import type { ReactNode } from "react";
import "./TreeDetail.css";

interface Props {
  readonly title: string;
  /** L'étiquette du niveau (« 2/10 »), à côté du titre, ou rien. */
  readonly tag: string | null;
  /** Un mot d'honneur (« Favorisée »), précédé de la pastille de gomme-gutte, ou rien. */
  readonly badge: string | null;
  readonly testId: string;
  readonly children: ReactNode;
}

/**
 * La fiche d'une seule recherche, sous l'arbre : son nom, son niveau, et ce que l'on en dit.
 * Elle change quand on touche un autre médaillon : le lecteur d'écran annonce son titre et son
 * niveau, pas le reste, où des chiffres bougent avec le temps (ce qui manque, l'attente).
 */
export function TreeDetail({ title, tag, badge, testId, children }: Props) {
  return (
    <section className="tree-detail" data-testid={testId}>
      <header className="tree-detail-head" aria-live="polite" aria-atomic="true">
        <h3 className="tree-detail-title">{title}</h3>
        {tag !== null && <span className="tree-detail-tag">{tag}</span>}
      </header>
      {badge !== null && (
        <p className="tree-detail-badge">
          <span className="tree-detail-dot" aria-hidden="true" />
          {badge}
        </p>
      )}
      {children}
    </section>
  );
}
