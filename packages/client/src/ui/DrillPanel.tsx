import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { drillLegend } from "../game/drillFacts";
import { chosenNode, drillTree } from "../game/researchTree";
import type { Lang } from "../game/text";
import { useArrived } from "../game/pageFrame";
import { DrillDetail } from "./DrillDetail";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchHead } from "./ResearchHead";
import { ResearchTree } from "./ResearchTree";
import { ScreenLegend } from "./ScreenLegend";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
  readonly title: string;
}

/**
 * La recherche militaire : de petits pouvoirs pour toutes les cellules filles, dessinés en
 * arbre, le Centrosome en tronc. Toucher un pouvoir montre son détail dessous : ce qu'il fait,
 * plutôt qu'une phrase générale (demande du propriétaire, 09/12/2026).
 */
export function DrillPanel({ state, lang, onOrder, onOpenStore, title }: Props) {
  const [touched, setTouched] = useTreeChoice("drills");
  const tree = drillTree(state, lang);
  const chosen = chosenNode(tree, touched);
  const arrived = useArrived();
  return (
    <>
      <ResearchHead
        {...{ state, lang, title }}
        helped={arrived !== null}
        own={() => (chosen === null ? [] : drillLegend(state, lang, chosen.id))}
      />
      <section className="drills" data-testid="drills">
        <ResearchTree
          tree={tree}
          chosen={chosen?.id ?? null}
          onChoose={setTouched}
          trunkIcon={<OrganelleGlyph id="reticulum" />}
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
        {chosen !== null && arrived === null && (
          <ScreenLegend
            lang={lang}
            gesture="legendDrills"
            entries={() => drillLegend(state, lang, chosen.id)}
            testId="drills-legend"
          />
        )}
      </section>
    </>
  );
}
