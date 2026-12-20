import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { zoneRichWaters } from "../game/cutMenu";
import { cutTargets, TABLE_LIMITS } from "../game/cutTargets";
import type { CutShow } from "../game/cutTargets";
import { SheetLead } from "../game/sheetLead";
import type { Lang } from "../game/text";
import { CutTargetSheet } from "./CutTargetSheet";
import { MigrateSheet } from "./MigrateSheet";
import { MoveSheet } from "./MoveSheet";
import { TargetHead } from "./TargetHead";

/**
 * Ce que la coupe a ouvert : la fiche d'une cible, la remontée, le déménagement vers les eaux
 * riches, ou vers une case choisie (gardée du doigt, ou marquée par « Aller à »).
 */
export type CutOpen =
  | { readonly type: "target"; readonly id: string }
  | { readonly type: "rise" }
  | { readonly type: "move" }
  | { readonly type: "cell"; readonly cell: { readonly x: number; readonly y: number } };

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
}

/**
 * Les fiches qui s'ouvrent depuis la coupe ou son tableau. La fiche d'une cible garde son
 * contenu (lieu, proie, prédateur, rival, gisement), coiffé de sa gravure et de sa couleur. La
 * cible a disparu (récoltée, partie) : la fiche se ferme d'elle-même.
 */
export function CutSheets(props: Props) {
  const { state, lang, open } = props;
  const close = (): void => {
    props.onOpen(null);
  };
  if (open.type === "rise") {
    return (
      <MigrateSheet
        state={state}
        lang={lang}
        onClose={close}
        onOrder={props.onOrder}
        onOpenStore={props.onOpenStore}
        onMoved={close}
      />
    );
  }
  if (open.type === "move" || open.type === "cell") {
    const water = open.type === "cell" ? open.cell : zoneRichWaters(state)[0];
    if (water === undefined) return null;
    return (
      <MoveSheet
        state={state}
        lang={lang}
        cell={{ x: water.x, y: water.y }}
        onClose={close}
        onOrder={props.onOrder}
        onOpenStore={props.onOpenStore}
      />
    );
  }
  const show: CutShow = {
    prey: props.showPrey,
    world: props.showWorld,
    predators: props.showPredators,
  };
  const target = cutTargets(state, show, TABLE_LIMITS).find((entry) => entry.id === open.id);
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
