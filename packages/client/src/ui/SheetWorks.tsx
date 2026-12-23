import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type { Lang } from "../game/text";
import { BuildingNote } from "./BuildingNote";
import { SheetQueued } from "./SheetQueued";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

export function SheetWorks({ state, id, lang, onOrder }: Props) {
  const building = state.construction?.organelle === id ? state.construction : null;
  return (
    <>
      {building && <BuildingNote {...{ state, lang, building, onOrder }} />}
      <SheetQueued {...{ state, id, lang }} />
    </>
  );
}
