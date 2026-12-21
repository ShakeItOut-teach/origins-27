import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { amountLabel, durationFact } from "../game/cellFacts";
import { shownResources } from "../game/priceIcons";
import { formatAmount, formatDuration } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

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

/**
 * Un prix, en icônes et en chiffres (G-60) : chaque ressource avec son signe, celle qui manque en
 * corail ; la durée derrière le chronomètre. Chacun dit son nom aux lecteurs d'écran.
 */
export function CostLine({ state, cost, lang, durationMs, paidOnly, testId }: Props) {
  const shown = shownResources(cost, paidOnly === true);
  return (
    <span className="costs">
      {shown.map((key) => (
        <span
          key={key}
          className={`cost${state.resources[key] < cost[key] ? " is-missing" : ""}`}
          data-testid={testId === undefined ? undefined : `${testId}-${key}`}
          data-missing={state.resources[key] < cost[key] ? "" : undefined}
          role="img"
          aria-label={amountLabel(lang, key, cost[key])}
        >
          <ResourceIcon id={key} />
          {formatAmount(cost[key], lang)}
        </span>
      ))}
      {durationMs !== undefined && (
        <span
          className="cost cost-time"
          data-testid={testId === undefined ? undefined : `${testId}-time`}
          role="img"
          aria-label={durationFact(lang, durationMs).label}
        >
          <LineIcon name="time" size={20} />
          {formatDuration(durationMs, lang)}
        </span>
      )}
    </span>
  );
}
