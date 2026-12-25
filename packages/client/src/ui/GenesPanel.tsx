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
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useTreeChoice } from "../game/treeChoice";
import { useLegend } from "../game/useLegend";
import { arrivalLegend } from "../game/sheetLegend";
import { useArrived } from "../game/pageFrame";
import { ArrivalGains } from "./ArrivalGains";
import { GeneDetail } from "./GeneDetail";
import { GeneGrid } from "./GeneGrid";
import { GeneRowTake } from "./GeneRowTake";
import { GenesIntro } from "./GenesIntro";
import { IconLegend, LegendButton } from "./IconLegend";
import { PageHead } from "./PageHead";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly community: ShareSource | null;
  readonly title: string;
  readonly help: { readonly text: string; readonly gesture: Gesture };
  readonly onOrder: (order: Order) => void;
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
  const legend = useLegend(help.gesture);
  const shownId = shown?.id ?? null;
  const arrived = useArrived();
  const own = legend.open ? genesLegend(lang, grid, shownId, offer) : [];
  const entries = arrivalLegend(legend.open && arrived ? state : null, lang, own);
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
    <div className="genes" data-testid="genes" ref={root} tabIndex={-1}>
      <div className="research-head">
        <PageHead
          title={title}
          help={<LegendButton legend={legend} label={translate(lang, "legend.open")} />}
        />
        {offer !== null && <GenesIntro offer={offer} lang={lang} />}
      </div>
      <IconLegend
        legend={legend}
        label={translate(lang, "legend.title")}
        entries={entries}
        lead={<ArrivalGains {...{ state, lang }} />}
      >
        <p>{help.text}</p>
      </IconLegend>
      <GeneGrid
        grid={grid}
        bands={traitSegments(grid)}
        families={families}
        opens={rowNotes(grid, opens)}
        shown={shownId}
        waits={geneRowReady(state) && offer !== null && picks.length < offer.take}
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
