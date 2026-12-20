import { LineIcon } from "./LineIcon";
import "./GoMark.css";

/**
 * Le chevron au trait qui suit un lien ou une entrée de menu (G-03) : « aller » vers la droite,
 * « revenir » vers la gauche, « changer » en double flèche. Il remplace les flèches tapées au
 * clavier (→, ←, ⇄) ; décoratif, le texte du bouton dit déjà où il mène.
 */
export function GoMark({ to = "next" }: { readonly to?: "next" | "previous" | "swap" }) {
  return <LineIcon name={to} size={20} className="go-mark" />;
}
