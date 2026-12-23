import type { ReactNode } from "react";
import type { LegendEntry } from "../game/facts";
import type { useLegend } from "../game/useLegend";
import { FactGlyph, FactLevel } from "./FactView";
import { LineIcon } from "./LineIcon";
import { WaitBadge } from "./WaitBadge";
import "./Facts.css";

/**
 * Le « ? » qui ouvre et ferme la légende : un bouton icône, son nom dit à voix haute (G-58).
 * `className` remplace la forme commune (la case de 48 px de la carte) ; `closes` dessine la
 * croix une fois ouverte ; les enfants se posent dans le bouton (la pastille « 3/4 »).
 */
export function LegendButton(props: {
  readonly legend: ReturnType<typeof useLegend>;
  readonly label: string;
  readonly className?: string;
  readonly testId?: string;
  readonly closes?: boolean;
  readonly children?: ReactNode;
}) {
  const { legend } = props;
  return (
    <button
      ref={legend.button}
      type="button"
      className={`glyph-button ${props.className ?? "legend-button"}`}
      aria-label={props.label}
      aria-expanded={legend.open}
      aria-controls={legend.id}
      data-testid={props.testId ?? "legend-open"}
      onClick={legend.toggle}
    >
      <LineIcon name={props.closes === true && legend.open ? "close" : "help"} />
      {props.children}
    </button>
  );
}

/** Chaque icône de l'écran, et ce qu'elle veut dire ; dessous, ce qui reste à expliquer. */
export function IconLegend(props: {
  readonly legend: ReturnType<typeof useLegend>;
  readonly label: string;
  readonly entries: readonly LegendEntry[];
  readonly children?: ReactNode;
}) {
  const { legend } = props;
  if (!legend.open) return null;
  return (
    <div
      ref={legend.panel}
      id={legend.id}
      className="legend"
      role="region"
      aria-label={props.label}
      tabIndex={-1}
      data-testid="legend"
    >
      <ul className="legend-list">
        {props.entries.map((entry) => (
          <li key={entry.id} data-legend={entry.id}>
            <span className="legend-icon" aria-hidden="true">
              {entry.waiting !== undefined ? (
                <WaitBadge waiting={entry.waiting} on="legend" />
              ) : entry.mark !== undefined ? (
                <span className="legend-mark">{entry.mark}</span>
              ) : entry.icon === null ? (
                <FactLevel level={1} />
              ) : (
                <FactGlyph icon={entry.icon} />
              )}
            </span>
            <span>{entry.text}</span>
          </li>
        ))}
      </ul>
      {props.children}
    </div>
  );
}
