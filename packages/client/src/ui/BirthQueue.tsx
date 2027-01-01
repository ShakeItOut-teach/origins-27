import { boostChoices } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { birthLines } from "../game/centrosome";
import { centrosomeText } from "../game/centrosomeText";
import { noteGesture } from "../game/gestures";
import type { Lang } from "../game/text";
import { undoOrder } from "../game/undo";
import { BoostTools } from "./BoostTools";
import { LotList, LotQueue } from "./LotQueue";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

export function BirthQueue(
  props: Props & {
    readonly open: boolean;
    readonly onOpen: (open: boolean) => void;
    readonly onOrder: (order: Order) => boolean | undefined;
  },
) {
  const { state, lang, open, onOpen, onOrder } = props;
  const undoable = undoOrder(state, "training") !== null;
  return (
    <LotQueue
      {...{ lang, open }}
      lines={birthLines(state, lang)}
      lastFirst={undoable}
      timed={!undoable}
      testId="training"
      onOpen={(next) => {
        if (next) noteGesture("birthsOpen");
        onOpen(next);
      }}
    >
      {boostChoices(state, "training").length > 0 ? (
        <BoostTools {...{ state, lang, onOrder }} target="training" />
      ) : (
        <UndoButton {...{ state, lang, onOrder }} target="training" />
      )}
    </LotQueue>
  );
}

export function BirthList({ state, lang }: Props) {
  return (
    <LotList
      lang={lang}
      lines={birthLines(state, lang)}
      label={centrosomeText(lang, "centro.born.title")}
    />
  );
}
