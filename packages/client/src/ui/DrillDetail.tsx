import { drillMaxLevel, drillOffer, orderNeeds } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { DrillId, Order } from "@o27/data";
import { shortfalls } from "../game/missing";
import { drillFact, drillPriceShown } from "../game/drillFacts";
import { drillSteps } from "../game/researchTree";
import { levelOutOf, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { LineFact } from "./LineFact";
import { MissingBuildings } from "./MissingBuildings";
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
 * Le détail d'un pouvoir militaire, sous l'arbre : ce que fait le pouvoir, ce qu'il donne et
 * donnera, ce qui manque pour le payer, son prix et le geste qui l'achète.
 */
export function DrillDetail({ state, lang, id, onOrder, onOpenStore }: Props) {
  const offer = drillOffer(state, id);
  const poor = shortfalls(state, offer.cost).length > 0;
  // Les entraînements se font au Réticulum : sans lui, le refus le nomme, en lien (ADR 0104).
  const needs = orderNeeds(state, "drill");
  const open = drillPriceShown(state, id);
  const tag = levelOutOf(lang, state.drills[id], drillMaxLevel());
  return (
    <TreeDetail title={translate(lang, `drill.${id}.name`)} tag={tag} testId="drill-detail">
      <p className="tree-detail-effect" data-testid="drill-what">
        {translate(lang, `drill.${id}.text`)}
      </p>
      <p className="tree-detail-effect" data-testid="drill-effect">
        <LineFact fact={drillFact(state, lang, id)} />
      </p>
      {drillSteps(state, id).floor && (
        <p className="tree-detail-note" data-testid="drill-floor">
          {translate(lang, "tree.state.floor")}
        </p>
      )}
      {offer.blocked === "maxLevel" && (
        <p className="tree-detail-note">{translate(lang, "sheet.maxed")}</p>
      )}
      {offer.blocked === null && (
        <div className="tree-detail-act">
          <MissingBuildings lang={lang} missing={needs} />
          {open && (
            <>
              <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
              <MissingHint state={state} cost={offer.cost} lang={lang} />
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
            </>
          )}
        </div>
      )}
    </TreeDetail>
  );
}
