import type { PlayerState } from "@o27/core";
import { useContext, useState } from "react";
import type { CSSProperties } from "react";
import { cellGravureUrl, cellPigment, cellStage } from "../game/cellGravure";
import { NucleusMenuContext, NucleusMenuShown, menuTrigger } from "../game/nucleusMenu";
import { swatchColor } from "../game/pigment";
import { useHold } from "../game/useHold";
import "./CellGravure.css";

interface Props {
  readonly state: PlayerState;
  /** Ce que la cellule dit à voix haute. */
  readonly label: string;
  /** Un toucher sur la cellule : elle récolte. */
  readonly onTap: () => void;
}

/**
 * Votre cellule, au centre de la lame (ADR 0140) : la gravure de son stade, détourée dans l'eau,
 * lavée de votre teinte. Elle respire lentement ; touchée, elle frissonne et récolte. Un appui
 * long, le clic droit ou la touche Menu ouvrent le menu de la lame, comme sur le noyau (ADR 0137).
 * « Réduire les animations » coupe la respiration et le frisson (theme/app.css).
 */
export function CellGravure({ state, label, onTap }: Props) {
  const open = useContext(NucleusMenuContext);
  const hold = useHold(open);
  const trigger = menuTrigger(open, useContext(NucleusMenuShown));
  const [shivering, setShivering] = useState(false);
  const url = cellGravureUrl(cellStage(state.zone));
  const look = {
    "--cell-gravure": `url(${url})`,
    "--cell-wash": swatchColor(cellPigment(state)),
  } as CSSProperties;
  return (
    <button
      type="button"
      className={`cell-art${shivering ? " is-shivering" : ""}`}
      aria-label={label}
      data-testid="cell"
      {...trigger}
      {...hold}
      onClick={() => {
        setShivering(true);
        onTap();
      }}
    >
      <span
        className="cell-shiver"
        aria-hidden="true"
        onAnimationEnd={() => {
          setShivering(false);
        }}
      >
        <span className="cell-breath" style={look}>
          <img className="cell-gravure" src={url} alt="" draggable={false} />
          <span className="cell-wash" />
        </span>
      </span>
    </button>
  );
}
