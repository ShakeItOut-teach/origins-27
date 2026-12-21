import type { Fact, FactIcon, FactPart } from "../game/facts";
import { LineIcon } from "./LineIcon";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { SideShape } from "./SideShape";
import { TroopIcon } from "./TroopGlyph";
import "./FactLevel.css";
import "./Facts.css";

/**
 * L'icône d'un fait (ADR 0146) : au trait pour l'interface (20 px, G-05), gravée pour ce qui vit,
 * une cellule fille (24 px, dans une liste) ou la Paroi ; la forme d'un camp, celle de la carte
 * (G-57). Muette : le fait dit sa phrase.
 */
export function FactGlyph({ icon }: { readonly icon: FactIcon }) {
  if (icon.kind === "line") return <LineIcon name={icon.name} size={20} />;
  if (icon.kind === "troop") return <TroopIcon id={icon.id} size={24} />;
  if (icon.kind === "side") return <SideShape side={icon.side} />;
  return <OrganelleGlyph id={icon.kind === "organelle" ? icon.id : "wall"} />;
}

/** Le niveau en pilule, le chiffre en Plex Mono (G-06) ; `shown` : « 3/20 », écrit par les textes. */
export function FactLevel({
  level,
  shown,
}: {
  readonly level: number;
  readonly shown?: string | undefined;
}) {
  return <span className="fact-level">{shown ?? String(level)}</span>;
}

function Part({ part }: { readonly part: FactPart }) {
  return (
    <span className="fact-part">
      {part.icon !== undefined && <FactGlyph icon={part.icon} />}
      {part.name !== undefined && <span className="fact-name">{part.name}</span>}
      {part.text !== undefined && <span className="fact-text">{part.text}</span>}
      {part.level !== undefined && <FactLevel level={part.level} shown={part.levelShown} />}
    </span>
  );
}

/**
 * Un fait d'un rapport (ADR 0146, G-60) : des icônes et des chiffres à l'écran, sa phrase entière
 * pour les lecteurs d'écran, jamais affichée.
 */
export function FactView(props: {
  readonly fact: Fact;
  readonly testId?: string;
  readonly className?: string;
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
        <Part key={index} part={part} />
      ))}
    </span>
  );
}
