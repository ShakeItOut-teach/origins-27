import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./HelpFold.css";

/**
 * Une aide repliée derrière un « ? » (demande du propriétaire, 13/12/2026) : fermée, seul le
 * petit bouton se voit, en haut à droite de la page ; ouverte, sa phrase se lit sous le titre.
 * Le bouton dit ce qu'il ouvre (« Comment ça marche ? ») et s'il est ouvert.
 */
export function HelpFold(props: {
  readonly lang: Lang;
  readonly text: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  /** L'identifiant de la phrase, que le bouton commande. */
  readonly id: string;
}) {
  return (
    <>
      <button
        type="button"
        className={`help-fold${props.open ? " is-open" : ""}`}
        aria-label={translate(props.lang, "research.helpFold")}
        aria-expanded={props.open}
        aria-controls={props.id}
        data-testid="help-fold"
        onClick={props.onToggle}
      >
        <span className="help-fold-mark" aria-hidden="true">
          {translate(props.lang, "research.helpFoldMark")}
        </span>
      </button>
      <p className="help-fold-text" id={props.id} hidden={!props.open} data-testid="help-fold-text">
        {props.text}
      </p>
    </>
  );
}
