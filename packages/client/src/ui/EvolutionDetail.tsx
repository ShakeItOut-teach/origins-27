import { researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { EvolutionId, Order } from "@o27/data";
import { shortfalls } from "../game/missing";
import { evolutionBlockReason, evolutionSteps } from "../game/researchTree";
import { evolutionEffectFact } from "../game/statFacts";
import { FactView } from "./FactView";
import { formatDuration, levelOutOf, translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingBuildings } from "./MissingBuildings";
import { MissingEvolution } from "./MissingEvolution";
import { MissingHint } from "./MissingHint";
import { StorageHint } from "./StorageHint";
import { TreeDetail } from "./TreeDetail";
import type { TreeHelp } from "./TreeDetail";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: EvolutionId;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
  readonly onChoose: (id: EvolutionId) => void;
  readonly help?: TreeHelp | null;
}

/** Ce que fait l'évolution, et, passé le plancher, que le niveau suivant n'apporte rien (T1-63). */
function EvolutionEffect({ state, lang, id }: Pick<Props, "state" | "lang" | "id">) {
  const { floor } = evolutionSteps(state, id);
  return (
    <>
      <p className="tree-detail-effect">
        <FactView fact={evolutionEffectFact(state, lang, id)} testId="evolution-effect" />
      </p>
      {floor && (
        <p className="tree-detail-note" data-testid="evolution-floor">
          {translate(lang, "tree.state.floor")}
        </p>
      )}
    </>
  );
}

/**
 * Le détail d'une évolution, sous l'arbre : ce qu'elle fait par niveau, ce qui l'empêche,
 * ce qui manque pour la payer, son prix, et le geste « Exprimer ».
 */
export function EvolutionDetail(props: Props) {
  const { state, lang, id, onOrder, onOpenStore, onChoose, help = null } = props;
  const offer = researchOffer(state, id);
  const running = state.research;
  const blocked = evolutionBlockReason(state, lang, id);
  const poor = shortfalls(state, offer.cost).length > 0;
  const tag = levelOutOf(lang, state.evolutions[id], BALANCE.research.maxLevel);
  return (
    <TreeDetail
      title={translate(lang, `evolution.${id}.name`)}
      tag={tag}
      testId="evolution-detail"
      help={help}
    >
      <EvolutionEffect state={state} lang={lang} id={id} />
      {/* Le Plasmide manque, ou n'est pas assez haut : le refus nomme l'organite, en lien (ADR 0104). */}
      {offer.blocked === "needsOrganelle" && (
        <div className="tree-detail-act">
          <MissingBuildings lang={lang} missing={offer.missing} />
        </div>
      )}
      {offer.blocked === "needsEvolution" && offer.below !== null && (
        <div className="tree-detail-act">
          <MissingEvolution lang={lang} need={offer.below} onChoose={onChoose} />
        </div>
      )}
      {offer.blocked === "maxLevel" && blocked !== null && (
        <FactView
          fact={{ label: blocked, parts: [{ icon: { kind: "line", name: "done" } }] }}
          className="tree-detail-note"
        />
      )}
      {/* Celle-ci s'exprime : le temps qui reste. Une autre : le refus dit pourquoi (G-38). */}
      {blocked === null && running !== null && running.evolution === id && (
        <FactView
          fact={{
            label: translate(lang, "tree.state.running"),
            parts: [
              {
                icon: { kind: "line", name: "time" },
                text: formatDuration(running.endsAt - state.now, lang),
              },
            ],
          }}
          className="tree-detail-note"
        />
      )}
      {blocked === null && (
        <div className="tree-detail-act">
          {running !== null && running.evolution !== id && (
            <p className="tree-detail-note">
              {tutorialText(translate(lang, "state.researching"), (key) => translate(lang, key))}
            </p>
          )}
          <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
          {running === null && <MissingHint state={state} cost={offer.cost} lang={lang} />}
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
