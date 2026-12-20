import type { PlayerState } from "@o27/core";
import type { MutationId, Order } from "@o27/data";
import { useEffect, useState } from "react";
import {
  choosableRow,
  chooseOrder,
  geneGrid,
  livePicks,
  rowNotes,
  rowsOpening,
  shownGene,
  togglePick,
  traitSegments,
} from "../game/geneGrid";
import { noteGesture } from "../game/gestures";
import type { Lang } from "../game/text";
import { useTreeChoice } from "../game/treeChoice";
import { GeneDetail } from "./GeneDetail";
import { GeneGrid } from "./GeneGrid";
import { GeneRowTake } from "./GeneRowTake";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly onOrder: (order: Order) => void;
}

/**
 * Les gènes (ADR 0112) : la grille entière, trois lignes de quatre gènes, une colonne par
 * famille. Dans la ligne ouverte, toucher un gène le choisit (le premier touché ouvre le premier
 * trait) ; « Prendre » demande la confirmation. Le détail du gène touché suit la grille ; le
 * bouton qui prend la ligne reste collé en bas de l'écran (ADR 0085).
 */
export function GenesPanel({ state, lang, families, onOrder }: Props) {
  const [touched, setTouched] = useTreeChoice("genes");
  const [chosen, setChosen] = useState<readonly MutationId[]>([]);
  // La grille ouverte est un geste compté (C-17).
  useEffect(() => {
    noteGesture("geneGrid");
  }, []);
  const offer = choosableRow(state);
  const picks = livePicks(offer, chosen);
  const grid = geneGrid(state, picks);
  const opens = rowsOpening(state, grid, lang);
  const shown = shownGene(grid, touched);

  return (
    <div className="genes" data-testid="genes">
      <GeneGrid
        grid={grid}
        bands={traitSegments(grid)}
        families={families}
        opens={rowNotes(grid, opens)}
        shown={shown?.id ?? null}
        lang={lang}
        onTouch={(cell) => {
          setTouched(cell.id);
          if (offer !== null && (cell.look === "open" || cell.look === "picked")) {
            setChosen(togglePick(picks, cell.id, offer.take));
          }
        }}
      />
      {shown !== null && (
        <GeneDetail
          state={state}
          lang={lang}
          cell={shown}
          families={families}
          opens={opens[shown.row] ?? null}
        />
      )}
      {offer !== null && (
        <GeneRowTake
          state={state}
          lang={lang}
          offer={offer}
          picks={picks}
          onPicks={setChosen}
          onTake={(genes) => {
            onOrder(chooseOrder(genes));
            setChosen([]);
          }}
          docked
        />
      )}
    </div>
  );
}
