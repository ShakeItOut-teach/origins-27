import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { Gesture } from "@o27/data";
import { noteGesture } from "../game/gestures";
import type { LegendEntry } from "../game/facts";
import { FactGlyph, FactLevel } from "./FactView";
import { LineIcon } from "./LineIcon";
import "./Facts.css";

/**
 * La légende d'un écran de rapports (ADR 0146, G-60) : un petit « ? » discret l'ouvre sur place,
 * sans fenêtre de plus (G-18). Échap la referme et rend le focus au « ? », sans fermer la fenêtre
 * qui la porte ; le focus ne quitte jamais l'écran (F-12). `gesture` : le geste compté à chaque
 * ouverture (C-17).
 */
export function useLegend(gesture?: Gesture): {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly id: string;
  readonly button: RefObject<HTMLButtonElement | null>;
  readonly panel: RefObject<HTMLDivElement | null>;
} {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      // La touche s'arrête ici : la fenêtre autour reste ouverte, seule la légende se ferme.
      event.stopPropagation();
      event.preventDefault();
      setOpen(false);
      button.current?.focus();
    };
    const targets: HTMLElement[] = [button.current, panel.current].filter(
      (found): found is HTMLButtonElement | HTMLDivElement => found !== null,
    );
    for (const target of targets) target.addEventListener("keydown", onKeyDown);
    return () => {
      for (const target of targets) target.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  return {
    open,
    toggle: () => {
      if (!open && gesture !== undefined) noteGesture(gesture);
      setOpen(!open);
    },
    id,
    button,
    panel,
  };
}

/** Le « ? » qui ouvre et ferme la légende : un bouton icône, son nom dit à voix haute (G-58). */
export function LegendButton(props: {
  readonly legend: ReturnType<typeof useLegend>;
  readonly label: string;
}) {
  const { legend } = props;
  return (
    <button
      ref={legend.button}
      type="button"
      className="glyph-button legend-button"
      aria-label={props.label}
      aria-expanded={legend.open}
      aria-controls={legend.id}
      data-testid="legend-open"
      onClick={legend.toggle}
    >
      <LineIcon name="help" />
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
              {entry.icon === null ? <FactLevel level={1} /> : <FactGlyph icon={entry.icon} />}
            </span>
            <span>{entry.text}</span>
          </li>
        ))}
      </ul>
      {props.children}
    </div>
  );
}
