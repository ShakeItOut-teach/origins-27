import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { formatAmount, formatDuration } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
  /** La durée du chantier, s'il en a une. */
  readonly durationMs?: number;
}

/** Un prix : chaque ressource avec son signe ; celle qui manque se montre en garance. */
export function CostLine({ state, cost, lang, durationMs }: Props) {
  return (
    <span className="costs">
      {RESOURCE_IDS.map((key) => (
        <span key={key} className={`cost${state.resources[key] < cost[key] ? " is-missing" : ""}`}>
          <ResourceIcon id={key} />
          {formatAmount(cost[key], lang)}
        </span>
      ))}
      {durationMs !== undefined && (
        <span className="cost cost-time">{formatDuration(durationMs)}</span>
      )}
    </span>
  );
}
