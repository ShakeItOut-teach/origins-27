import { richWaterSpots } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useEffect } from "react";
import { targetById } from "../game/cutTargets";
import type { CutShow, CutTarget } from "../game/cutTargets";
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
  | { readonly type: "cell"; readonly cell: OceanCell };

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly showPrey: boolean;
  readonly showWorld: boolean;
  readonly showPredators: boolean;
  readonly open: CutOpen;
  /** La cible ouverte, quand la coupe la montre déjà ; `null` sinon (tableau, calque éteint). */
  readonly found: CutTarget | null;
  readonly onOpen: (open: CutOpen | null) => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenStore: () => void;
}

/**
 * La cible d'une fiche : celle que la coupe montre, sinon celle-là seule, cherchée par son
 * identifiant où qu'elle soit (le tableau, ou plus loin, là où une sortie est en route : la coupe
 * la garde, ADR 0143 point 2), sans calculer l'offre des autres (F-16).
 */
function sheetTarget(props: Props, id: string): CutTarget | undefined {
  if (props.found?.id === id) return props.found;
  const show: CutShow = {
    prey: props.showPrey,
    world: props.showWorld,
    predators: props.showPredators,
  };
  return targetById(props.state, show, id);
}

/**
 * Les fiches qui s'ouvrent depuis la coupe ou son tableau. La fiche d'une cible garde son
 * contenu (lieu, proie, prédateur, rival, gisement), coiffé de sa gravure et de sa couleur. La
 * cible a disparu (récoltée, partie) : la fiche se ferme vraiment, et ne revient pas seule si la
 * cible revient.
 */
export function CutSheets(props: Props) {
  const { state, lang, open, onOpen } = props;
  const close = (): void => {
    onOpen(null);
  };
  // La case libre la plus proche dans l'eau riche la plus proche : la fiche ne bute pas sur une
  // case prise (le moteur, richWaterSpots).
  const water = open.type === "move" ? richWaterSpots(state)[0] : undefined;
  const target = open.type === "target" ? sheetTarget(props, open.id) : undefined;
  const gone =
    (open.type === "move" && water === undefined) ||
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
        onMoved={close}
      />
    );
  }
  const cell = open.type === "cell" ? open.cell : water;
  if (cell !== undefined) {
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
