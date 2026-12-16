import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { chosenNode, evolutionTree, fillText } from "../game/researchTree";
import { leftHoles } from "../game/doneAt";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EvolutionDetail } from "./EvolutionDetail";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchTree } from "./ResearchTree";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Dans le Noyau : les évolutions de la cellule, dessinées en arbre. Le Noyau est le tronc, une
 * branche par famille, un médaillon par évolution. Toucher un médaillon montre son détail
 * dessous. Les douze s'expriment dans toutes les saisons (RJ-03).
 */
export function EvolutionPanel({ state, lang, onOrder, onOpenStore }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [touched, setTouched] = useTreeChoice("evolutions");
  const running = state.research;
  const tree = evolutionTree(state, lang);
  const chosen = chosenNode(tree, touched);

  return (
    <div className="evolutions" data-testid="evolutions">
      {running !== null && (
        <p className="sheet-building" data-testid="research">
          {fillText(t("left.research"), {
            name: t(`evolution.${running.evolution}.name`),
            n: running.toLevel,
            ...leftHoles(running.endsAt, state.now, lang),
          })}
        </p>
      )}
      {running !== null && state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet"
          data-testid="boost-research"
          onClick={() => {
            onOrder({ type: "useBoost", target: "research" });
          }}
        >
          {fillText(t("tree.boost"), {
            t: formatAway(BALANCE.boost.minutes * 60_000, lang),
            n: state.boosts,
          })}
        </button>
      )}
      <UndoButton state={state} lang={lang} target="research" onOrder={onOrder} />
      <ResearchTree
        tree={tree}
        chosen={chosen?.id ?? null}
        onChoose={setTouched}
        trunkIcon={<OrganelleGlyph id="plasmid" />}
        compact
      />
      {chosen !== null && (
        <EvolutionDetail
          state={state}
          lang={lang}
          id={chosen.id}
          onOrder={onOrder}
          onOpenStore={onOpenStore}
        />
      )}
    </div>
  );
}
