import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import type { SpliceRefusalKind } from "../game/splice";
import type { Place } from "../game/tabs";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { TroopRefusal } from "./TroopRefusal";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: string;
  readonly kind: SpliceRefusalKind;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly queueSeen: boolean;
  readonly onQueue: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
}

type Stuck = Exclude<SpliceRefusalKind, "price">;

const SAID: Readonly<Record<Stuck, PageTextKey>> = {
  busy: "splice.full",
  locked: "splice.locked",
  away: "splice.away",
  both: "splice.both",
  none: "splice.none",
  posted: "state.allPlaced",
};

const WAYS: Readonly<Record<Exclude<Stuck, "busy">, PageTextKey>> = {
  locked: "splice.seeQueue",
  away: "splice.toTrips",
  both: "splice.toTrips",
  none: "splice.toNursery",
  posted: "rub.defense",
};

export function SpliceRefusal(props: Props) {
  const { state, lang, id, kind, cost, queueSeen, onQueue, onOpen, onGo } = props;
  if (kind === "price")
    return <TroopRefusal {...{ state, lang, id, cost, onOpen, onGo }} full={false} />;
  const go = (): void => {
    if (kind === "locked") onQueue();
    else if (kind === "none") onOpen("nursery");
    else if (kind === "posted") onGo({ tab: "stories", rubric: "defense" });
    else onGo({ tab: "map", rubric: "chart" });
  };
  return (
    <div className="troop-refusal" id={id} data-testid={`splice-why-${kind}`}>
      <p className="is-missing">
        {fillText(centrosomeText(lang, SAID[kind]), { n: BALANCE.splicing.queueSize })}
      </p>
      {kind !== "busy" && !(kind === "locked" && queueSeen) && (
        <button
          type="button"
          className="link-button"
          data-testid={`splice-way-${kind}`}
          onClick={go}
        >
          {centrosomeText(lang, WAYS[kind])}
          <GoMark />
        </button>
      )}
    </div>
  );
}
