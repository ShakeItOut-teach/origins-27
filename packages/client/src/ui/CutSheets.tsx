import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useEffect } from "react";
import { targetById } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { SheetLead } from "../game/sheetLead";
import type { Lang } from "../game/text";
import { CutMarches } from "./CutMarches";
import { CutTargetSheet } from "./CutTargetSheet";
import { MigrateSheet } from "./MigrateSheet";
import { MoveSheet } from "./MoveSheet";
import { TargetHead } from "./TargetHead";

export type CutOpen =
  | { readonly type: "target"; readonly id: string }
  | { readonly type: "rise" }
  | { readonly type: "marches" }
  | { readonly type: "cell"; readonly cell: OceanCell };

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly showPrey: boolean;
  readonly showWorld: boolean;
  readonly showPredators: boolean;
  readonly open: CutOpen;
  readonly onOpen: (open: CutOpen | null) => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
  readonly onMoved: (cell: OceanCell) => void;
}

const showOf = (props: Props): CutShow => ({
  prey: props.showPrey,
  world: props.showWorld,
  predators: props.showPredators,
});

/**
 * Les fiches qui s'ouvrent depuis la carte ou son tableau. La fiche d'une cible garde son
 * contenu (lieu, proie, prédateur, rival, gisement), coiffé de sa gravure et de sa couleur. La
 * cible a disparu (récoltée, partie) : la fiche se ferme vraiment, et ne revient pas seule si la
 * cible revient.
 */
export function CutSheets(props: Props) {
  const { state, lang, open, onOpen } = props;
  const close = (): void => {
    onOpen(null);
  };
  const target = open.type === "target" ? targetById(state, showOf(props), open.id) : undefined;
  const gone =
    (open.type === "marches" && state.sorties.length === 0) ||
    (open.type === "target" && target === undefined);
  useEffect(() => {
    if (gone) onOpen(null);
  }, [gone, onOpen]);
  if (open.type === "rise") {
    return (
      <MigrateSheet
        state={state}
        lang={lang}
        onClose={close}
        onOrder={props.onOrder}
        onOpenStore={props.onOpenStore}
        onMoved={props.onMoved}
      />
    );
  }
  if (open.type === "marches") {
    if (gone) return null;
    return (
      <CutMarches
        state={state}
        lang={lang}
        targetOf={(id) => targetById(state, showOf(props), id)}
        onTarget={(id) => {
          onOpen({ type: "target", id });
        }}
        onClose={close}
        onOrder={props.onOrder}
      />
    );
  }
  if (open.type === "cell") {
    const { cell } = open;
    return (
      <MoveSheet
        state={state}
        lang={lang}
        cell={{ x: cell.x, y: cell.y }}
        onClose={close}
        onOrder={props.onOrder}
        onOpenStore={props.onOpenStore}
      />
    );
  }
  if (target === undefined) return null;
  return (
    <SheetLead value={<TargetHead target={target} lang={lang} />}>
      <CutTargetSheet
        state={state}
        lang={lang}
        target={target}
        onClose={close}
        onOrder={props.onOrder}
      />
    </SheetLead>
  );
}
