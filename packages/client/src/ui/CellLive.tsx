import type { Creature, PlayerState } from "@o27/core";
import { useMemo, useState } from "react";
import { cellScene } from "../cell/scene";
import type { Lang } from "../game/text";
import { CellCanvas } from "./OnDemandViews";
import "./CellLive.css";

interface Props {
  readonly state: PlayerState;
  readonly creature: Creature;
  /** Ce que la cellule dit à voix haute. */
  readonly label: string;
  /** Un toucher sur la cellule : elle récolte. */
  readonly onTap: () => void;
  readonly lang: Lang;
}

/**
 * Votre cellule, au centre de la lame (ADR 0151) : la cellule dessinée par le jeu, à votre teinte,
 * que le propriétaire a préférée à la gravure (19/12/2026). Elle respire (`cell/draw.ts`) ; touchée,
 * elle récolte et frissonne, une fois. « Réduire les animations » coupe le frisson (bloc universel
 * de `theme/app.css`) et fige le dessin (G-53).
 */
export function CellLive({ state, creature, label, onTap, lang }: Props) {
  const [shivering, setShivering] = useState(false);
  const scene = useMemo(
    () =>
      cellScene(
        {
          seed: state.seed,
          organelles: state.organelles,
          construction: state.construction,
          research: state.research,
          companion: state.companion,
        },
        creature,
      ),
    [state.seed, creature, state.organelles, state.construction, state.research, state.companion],
  );
  return (
    <div
      className={`cell-live${shivering ? " is-shivering" : ""}`}
      onAnimationEnd={(event) => {
        // Seul son frisson le finit : le fondu d'un enfant (la planche fixe) ne le coupe pas.
        if (event.animationName === "cell-shiver") setShivering(false);
      }}
    >
      <CellCanvas
        scene={scene}
        label={label}
        lang={lang}
        onTap={() => {
          setShivering(true);
          onTap();
        }}
      />
    </div>
  );
}
