import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { bornText } from "../game/doneAt";
import type { Lang } from "../game/text";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

/** Sous les cellules filles : les naissances en cours (QV-01), et « Annuler » dans la minute (QV-12). */
export function TrainingNote({ state, lang, onOrder }: Props) {
  if (state.training === null) return null;
  return (
    <>
      <p className="sheet-building" data-testid="training">
        {bornText(state, state.training, lang)}
      </p>
      <UndoButton state={state} lang={lang} target="training" onOrder={onOrder} />
    </>
  );
}
