import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { chosenNode, drillTree } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { DrillDetail } from "./DrillDetail";
import { OrganelleIcon } from "./icons";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchTree } from "./ResearchTree";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * La recherche militaire : de petits pouvoirs pour toutes les cellules filles, dessinés en
 * arbre, la Pouponnière en tronc. Toucher un pouvoir montre son détail dessous.
 */
export function DrillPanel({ state, lang, onOrder, onOpenStore }: Props) {
  const [touched, setTouched] = useTreeChoice("drills");
  const tree = drillTree(state, lang);
  const chosen = chosenNode(tree, touched);
  return (
    <section className="drills" data-testid="drills">
      <ResearchTree
        tree={tree}
        chosen={chosen?.id ?? null}
        onChoose={setTouched}
        trunkIcon={<OrganelleIcon id="nursery" />}
      />
      {chosen !== null && (
        <DrillDetail
          state={state}
          lang={lang}
          id={chosen.id}
          onOrder={onOrder}
          onOpenStore={onOpenStore}
        />
      )}
      <p className="sheet-role">{translate(lang, "drills.text")}</p>
    </section>
  );
}
