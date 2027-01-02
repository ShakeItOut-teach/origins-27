import type { PlayerState } from "@o27/core";
import type { Gesture, MutationId, Order } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { genesLegend } from "../game/geneFacts";
import {
  choosableRow,
  chooseOrder,
  geneGrid,
  geneRowReady,
  livePicks,
  rowNotes,
  rowsOpening,
  shownGene,
  togglePick,
  traitSegments,
} from "../game/geneGrid";
import { useShares } from "../game/geneShares";
import type { ShareSource } from "../game/geneShares";
import { noteGesture } from "../game/gestures";
import type { Lang } from "../game/text";
import { useTreeChoice } from "../game/treeChoice";
import { GeneDetail } from "./GeneDetail";
import { GeneGrid } from "./GeneGrid";
import { GeneRowTake } from "./GeneRowTake";
import { GenesIntro } from "./GenesIntro";
import { ResearchHead } from "./ResearchHead";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly community: ShareSource | null;
  readonly title: string;
  readonly help: { readonly text: string; readonly gesture: Gesture };
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

export function GenesPanel(props: Props) {
  const { state, lang, families, community, title, help, onOrder } = props;
  const [touched, setTouched] = useTreeChoice("genes");
  const root = useRef<HTMLDivElement>(null);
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
  const shares = useShares(community, offer !== null);
  const share = shown === null ? undefined : shares[shown.id];
  const shareRead = share !== undefined;
  useEffect(() => {
    if (shareRead) noteGesture("mutationShare");
  }, [shareRead]);
  const shownId = shown?.id ?? null;
  const detail = shown !== null && (
    <GeneDetail
      state={state}
      lang={lang}
      cell={shown}
      families={families}
      opens={opens[shown.row] ?? null}
      share={share}
    />
  );
  const inGrid =
    shown !== null && grid.some((row) => row.row === shown.row && row.state !== "done");

  return (
    <div
      className="genes"
      data-testid="genes"
      data-draft={picks.length > 0 ? "" : undefined}
      ref={root}
      tabIndex={-1}
    >
      <ResearchHead
        {...{ state, lang, title }}
        gesture={help.gesture}
        helped
        own={() => genesLegend(lang, grid, shownId, offer)}
        intro={offer !== null && <GenesIntro offer={offer} lang={lang} />}
      >
        <p>{help.text}</p>
      </ResearchHead>
      <GeneGrid
        grid={grid}
        bands={traitSegments(grid)}
        families={families}
        opens={rowNotes(grid, opens)}
        shown={shownId}
        waits={geneRowReady(state) && offer !== null && picks.length === 0}
        under={inGrid ? { row: shown.row, detail } : null}
        lang={lang}
        onTouch={(cell) => {
          setTouched(cell.id);
          if (offer !== null && (cell.look === "open" || cell.look === "picked")) {
            setChosen(togglePick(picks, cell.id, offer.take));
          }
        }}
      />
      {!inGrid && detail}
      {offer !== null && (
        <GeneRowTake
          state={state}
          lang={lang}
          offer={offer}
          picks={picks}
          onPicks={setChosen}
          onOpenStore={props.onOpenStore}
          onTake={(genes) => {
            onOrder(chooseOrder(genes));
            setChosen([]);
            root.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </div>
  );
}
