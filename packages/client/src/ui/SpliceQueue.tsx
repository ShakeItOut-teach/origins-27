import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { centrosomeText } from "../game/centrosomeText";
import { noteGesture } from "../game/gestures";
import { spliceQueue } from "../game/splice";
import type { Lang } from "../game/text";
import { LotList, LotQueue } from "./LotQueue";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

export function SpliceQueue(
  props: Props & {
    readonly open: boolean;
    readonly onOpen: (open: boolean) => void;
    readonly onOrder: (order: Order) => void;
  },
) {
  const { state, lang, open, onOpen, onOrder } = props;
  return (
    <LotQueue
      {...{ lang, open }}
      lines={spliceQueue(state, lang)}
      lastFirst
      timed
      testId="splicing"
      onOpen={(next) => {
        if (next) noteGesture("splicesOpen");
        onOpen(next);
      }}
    >
      <UndoButton {...{ state, lang, onOrder }} target="splicing" />
    </LotQueue>
  );
}

export function SpliceList({ state, lang }: Props) {
  return (
    <LotList
      lang={lang}
      lines={spliceQueue(state, lang)}
      label={centrosomeText(lang, "splice.title")}
    />
  );
}
