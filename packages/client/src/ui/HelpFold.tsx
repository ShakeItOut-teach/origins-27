import type { Gesture } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./HelpFold.css";

interface ButtonProps {
  readonly lang: Lang;
  readonly open: boolean;
  readonly onToggle: () => void;
  /** L'identifiant de ce que le bouton ouvre. */
  readonly id: string;
  /** Le geste compté quand on ouvre cette aide-là. */
  readonly gesture: Gesture;
  /** Ce que le bouton dit au lecteur d'écran ; par défaut, « Comment ça marche ? ». */
  readonly label?: string;
}

/**
 * Le « ? » d'une aide repliée : il dit ce qu'il ouvre et s'il est ouvert. Chaque ouverture est
 * comptée, avec le geste propre à cette aide (règle C-17) : on saura quelles règles restent
 * obscures. La fermeture ne compte pas.
 */
export function HelpFoldButton(props: ButtonProps) {
  return (
    <button
      type="button"
      className={`help-fold${props.open ? " is-open" : ""}`}
      aria-label={props.label ?? translate(props.lang, "research.helpFold")}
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
  );
}

/**
 * Une aide repliée derrière un « ? » (demande du propriétaire, 13/12/2026) : fermée, seul le
 * petit bouton se voit, en haut à droite de la page ; ouverte, sa phrase se lit sous le titre.
 */
export function HelpFold(props: ButtonProps & { readonly text: string }) {
  return (
    <>
      <HelpFoldButton {...props} />
      <p className="help-fold-text" id={props.id} hidden={!props.open} data-testid="help-fold-text">
        {props.text}
      </p>
    </>
  );
}
