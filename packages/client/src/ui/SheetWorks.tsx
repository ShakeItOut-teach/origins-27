import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type { Lang } from "../game/text";
import { BoostTools } from "./BoostTools";
import { SheetQueued } from "./SheetQueued";

interface Props {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean | undefined;
}

export function SheetWorks({ state, id, lang, onOrder }: Props) {
  return (
    <>
      {state.construction?.organelle === id && (
        <BoostTools {...{ state, lang, onOrder }} target="construction" />
      )}
      <SheetQueued {...{ state, id, lang }} />
    </>
  );
}
