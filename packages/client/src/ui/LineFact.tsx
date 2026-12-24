import type { Fact } from "../game/facts";
import { LineIcon } from "./LineIcon";
import "./FactLevel.css";
import "./Facts.css";

/**
 * Un fait au trait seulement (G-60), pour ce qui se montre dès le premier écran (la fiche d'un
 * organite) : ses icônes au trait (20 px, G-05), ses chiffres, ses noms (un rang), ses niveaux en pilule, sans les
 * gravures de `FactView`, chargées à la demande (F-15). Sa phrase entière est dite aux lecteurs
 * d'écran, jamais affichée.
 */
export function LineFact(props: {
  readonly fact: Fact;
  readonly className?: string;
  readonly testId?: string | undefined;
}) {
  const { fact } = props;
  return (
    <span
      className={`fact${props.className === undefined ? "" : ` ${props.className}`}`}
      role="img"
      aria-label={fact.label}
      data-testid={props.testId}
    >
      {fact.parts.map((part, index) => (
        <span key={index} className="fact-part">
          {part.icon?.kind === "line" && <LineIcon name={part.icon.name} size={20} />}
          {part.text !== undefined && <span className="fact-text">{part.text}</span>}
          {part.name !== undefined && <span className="fact-name">{part.name}</span>}
          {part.level !== undefined && <span className="fact-level">{String(part.level)}</span>}
        </span>
      ))}
    </span>
  );
}
