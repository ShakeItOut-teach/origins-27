import { RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { formatAmount } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

type Amounts = Readonly<Record<ResourceId, number>>;

export function ZoneCost(props: {
  readonly cost: Amounts;
  readonly lang: Lang;
  readonly held?: Amounts;
}) {
  const { cost, lang, held = cost } = props;
  return (
    <div className="costs">
      {RESOURCE_IDS.map((id) => (
        <span key={id} className={`cost${held[id] < cost[id] ? " is-missing" : ""}`}>
          <ResourceIcon id={id} />
          {formatAmount(cost[id], lang)}
        </span>
      ))}
    </div>
  );
}
