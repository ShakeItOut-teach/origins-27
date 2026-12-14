import { researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { EvolutionId, Order } from "@o27/data";
import { shortfalls } from "../game/missing";
import { evolutionBlockReason, evolutionEffect, fillText } from "../game/researchTree";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { StorageHint } from "./StorageHint";
import { TreeDetail } from "./TreeDetail";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: EvolutionId;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Le détail d'une évolution, sous l'arbre : ce qu'elle fait par niveau, ce qui l'empêche,
 * ce qui manque pour la payer, son prix, et le geste « Exprimer ».
 */
export function EvolutionDetail({ state, lang, id, onOrder, onOpenStore }: Props) {
  const offer = researchOffer(state, id);
  const running = state.research;
  const blocked = evolutionBlockReason(state, lang, id);
  const poor = shortfalls(state, offer.cost).length > 0;
  const tag = fillText(translate(lang, "tree.level"), {
    n: state.evolutions[id],
    m: BALANCE.research.maxLevel,
  });
  return (
    <TreeDetail title={translate(lang, `evolution.${id}.name`)} tag={tag} testId="evolution-detail">
      <p className="tree-detail-effect">{evolutionEffect(state, lang, id)}</p>
      {/* Le Plasmide manque, ou n'est pas assez haut : le refus nomme l'organite, en lien (ADR 0104). */}
      {offer.blocked === "needsOrganelle" ? (
        <MissingBuildings lang={lang} missing={offer.missing} />
      ) : (
        blocked !== null && <p className="tree-detail-note">{blocked}</p>
      )}
      {blocked === null && running !== null && (
        <p className="tree-detail-note">
          {tutorialText(
            translate(lang, running.evolution === id ? "tree.state.running" : "state.researching"),
            (key) => translate(lang, key),
          )}
        </p>
      )}
      {blocked === null && (
        <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
      )}
      {blocked === null && running === null && (
        <MissingHint state={state} cost={offer.cost} lang={lang} />
      )}
      {blocked === null && (
        <div className="tree-detail-act">
          <CostLine state={state} cost={offer.cost} lang={lang} durationMs={offer.durationMs} />
          <button
            type="button"
            className="button button-small"
            disabled={poor || running !== null}
            data-testid={`express-${id}`}
            onClick={() => {
              onOrder({ type: "research", evolution: id });
            }}
          >
            {translate(lang, "action.express")}
          </button>
        </div>
      )}
    </TreeDetail>
  );
}
