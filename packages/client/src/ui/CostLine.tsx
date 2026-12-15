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
  /** Ne montrer que les ressources à payer, pas celles qui ne coûtent rien. */
  readonly paidOnly?: boolean;
  /** Le début des `data-testid` : `<testId>-<ressource>`, et `<testId>-time` pour la durée. */
  readonly testId?: string;
}

/** Un prix : chaque ressource avec son signe ; celle qui manque se montre en garance. */
export function CostLine({ state, cost, lang, durationMs, paidOnly, testId }: Props) {
  const shown = paidOnly === true ? RESOURCE_IDS.filter((key) => cost[key] > 0) : RESOURCE_IDS;
  return (
    <span className="costs">
      {shown.map((key) => (
        <span
          key={key}
          className={`cost${state.resources[key] < cost[key] ? " is-missing" : ""}`}
          data-testid={testId === undefined ? undefined : `${testId}-${key}`}
          data-missing={state.resources[key] < cost[key] ? "" : undefined}
        >
          <ResourceIcon id={key} />
          {formatAmount(cost[key], lang)}
        </span>
      ))}
      {durationMs !== undefined && (
        <span
          className="cost cost-time"
          data-testid={testId === undefined ? undefined : `${testId}-time`}
        >
          {formatDuration(durationMs, lang)}
        </span>
      )}
    </span>
  );
}
