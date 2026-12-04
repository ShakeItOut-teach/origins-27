import { drillMaxLevel, drillOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { DrillId, Order } from "@o27/data";
import { drillEffect, fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingHint } from "./MissingHint";
import { StorageHint } from "./StorageHint";
import { TreeDetail } from "./TreeDetail";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: DrillId;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Le détail d'un pouvoir militaire, sous l'arbre : ce qu'il donne et donnera, ce qui manque
 * pour le payer (chaque niveau coûte le double), son prix et le geste qui l'achète.
 */
export function DrillDetail({ state, lang, id, onOrder, onOpenStore }: Props) {
  const offer = drillOffer(state, id);
  const poor = RESOURCE_IDS.some((key) => state.resources[key] < offer.cost[key]);
  const tag = fillText(translate(lang, "tree.level"), { n: state.drills[id], m: drillMaxLevel() });
  return (
    <TreeDetail
      title={translate(lang, `drill.${id}.name`)}
      tag={tag}
      badge={null}
      testId="drill-detail"
    >
      <p className="tree-detail-effect">{drillEffect(state, lang, id)}</p>
      {offer.blocked === "maxLevel" && (
        <p className="tree-detail-note">{translate(lang, "sheet.maxed")}</p>
      )}
      {offer.blocked === null && (
        <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      )}
      {offer.blocked === null && <MissingHint state={state} cost={offer.cost} lang={lang} />}
      {offer.blocked === null && (
        <div className="tree-detail-act">
          <CostLine state={state} cost={offer.cost} lang={lang} />
          <button
            type="button"
            className="button button-small"
            disabled={poor}
            data-testid={`drill-buy-${id}`}
            onClick={() => {
              onOrder({ type: "drill", power: id });
            }}
          >
            {translate(lang, "action.drill")}
          </button>
        </div>
      )}
    </TreeDetail>
  );
}
