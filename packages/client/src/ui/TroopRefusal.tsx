import type { OrderErrorCode, PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { MissingHint } from "./MissingHint";
import { StorageHint } from "./StorageHint";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly refusal: OrderErrorCode | null;
  readonly lifted: boolean;
  readonly onOpenStore: () => void;
}

export function TroopRefusal({ state, lang, cost, refusal, lifted, onOpenStore }: Props) {
  if (refusal === null)
    return (
      <p className="troop-bar-none" data-testid="count-none">
        {translate(lang, "centro.lot.none")}
      </p>
    );
  return (
    <>
      {refusal === "insufficient" && !lifted && (
        <StorageHint {...{ state, cost, lang, onOpenStore }} />
      )}
      <MissingHint {...{ state, cost, lang }} brief={lifted} />
      {refusal === "busy" && (
        <p className="troop-bar-full" data-testid="troop-bar-full">
          {fillText(translate(lang, "centro.born.full"), { n: state.trainingQueue.length })}
        </p>
      )}
    </>
  );
}
