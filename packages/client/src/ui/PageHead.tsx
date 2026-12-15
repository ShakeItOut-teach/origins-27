/**
 * L'en-tête d'une page d'onglet. Les pictogrammes des rubriques disent déjà où l'on est : le
 * numéro de planche, le grand titre, le double filet et la phrase en italique sont partis
 * (demande du propriétaire, 15/12/2026 : « Quelle terrible optimisation des espaces »). Le titre
 * reste, invisible, pour qui lit l'écran à voix haute.
 */
export function PageHead(props: {
  readonly title: string;
  /** L'identifiant du titre, quand la page s'y réfère (aria-labelledby). */
  readonly titleId?: string;
}) {
  return (
    <header className="page-head">
      <h2 className="page-title" id={props.titleId}>
        {props.title}
      </h2>
    </header>
  );
}
