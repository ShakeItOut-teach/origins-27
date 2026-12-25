import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { durationFact } from "../game/cellFacts";
import { shownResources } from "../game/priceIcons";
import type { Lang } from "../game/text";
import { PriceFigure, TimeFigure } from "./PriceFigure";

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
        <PriceFigure
          key={key}
          {...{ lang, id: key, amount: cost[key], className: "cost" }}
          missing={state.resources[key] < cost[key]}
          testId={testId === undefined ? undefined : `${testId}-${key}`}
        />
      ))}
      {durationMs !== undefined && (
        <TimeFigure
          {...{ lang, when: durationMs, className: "cost cost-time" }}
          label={durationFact(lang, durationMs).label}
          testId={testId === undefined ? undefined : `${testId}-time`}
        />
      )}
    </span>
  );
}
