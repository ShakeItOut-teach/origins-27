import type { Gesture } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./HelpFold.css";

/**
 * Une aide repliée derrière un « ? » (demande du propriétaire, 13/12/2026) : fermée, seul le
 * petit bouton se voit, en haut à droite de la page ; ouverte, sa phrase se lit sous le titre.
 * Le bouton dit ce qu'il ouvre (« Comment ça marche ? ») et s'il est ouvert. Chaque ouverture
 * est comptée, avec le geste propre à cette aide (règle C-17) : on saura quelles règles restent
 * obscures. La fermeture ne compte pas.
 */
export function HelpFold(props: {
  readonly lang: Lang;
  readonly text: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  /** L'identifiant de la phrase, que le bouton commande. */
  readonly id: string;
  /** Le geste compté quand on ouvre cette aide-là. */
  readonly gesture: Gesture;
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
        onClick={() => {
          if (!props.open) noteGesture(props.gesture);
          props.onToggle();
        }}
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
