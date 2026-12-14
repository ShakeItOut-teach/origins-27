import { mutationPool, nextMutationPrice, orderNeeds } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { chosenNode, geneTree } from "../game/researchTree";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { GeneDetail } from "./GeneDetail";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchTree } from "./ResearchTree";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly onOrder: (order: Order) => void;
}

/**
 * Les gènes : ce que l'on porte, dessiné en arbre, puis de quoi muter. Avant le palier des
 * familles, une seule branche, celle des gènes portés ; ensuite une branche par famille, et
 * le détail d'un gène dit ce que sa famille ouvre (cellule fille de rang 2, lignée).
 */
export function GenesPanel({ state, lang, families, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [touched, setTouched] = useTreeChoice("genes");
  const price = nextMutationPrice(state);
  const left = mutationPool(state).length;
  const poor = state.resources.proteins < price;
  // Les mutations se vendent au Plasmide : sans lui, le bouton est éteint et dit pourquoi (ADR 0104).
  const needs = orderNeeds(state, "buyMutation");
  const tree = geneTree(state, lang, families);
  const chosen = chosenNode(tree, touched);

  return (
    <div className="genes" data-testid="genes">
      {chosen === null ? (
        <p className="sheet-note">{t("research.genes.none")}</p>
      ) : (
        <>
          <ResearchTree tree={tree} chosen={chosen.id} onChoose={setTouched} />
          <GeneDetail state={state} lang={lang} id={chosen.id} families={families} />
        </>
      )}
      {left === 0 ? (
        <p className="sheet-note" data-testid="genes-all">
          {t("research.genes.all")}
        </p>
      ) : (
        state.mutationOffer === null && (
          <div className="genes-buy">
            <MissingBuildings lang={lang} missing={needs} />
            <MissingHint
              state={state}
              cost={{ sugar: 0, bricks: 0, proteins: price }}
              lang={lang}
            />
            <button
              type="button"
              className="mutate"
              disabled={poor || needs.length > 0}
              data-testid="mutate"
              onClick={() => {
                onOrder({ type: "buyMutation" });
              }}
            >
              {t("action.mutate")}
              <ResourceIcon id="proteins" />
              {formatAmount(price, lang)}
            </button>
          </div>
        )
      )}
    </div>
  );
}
