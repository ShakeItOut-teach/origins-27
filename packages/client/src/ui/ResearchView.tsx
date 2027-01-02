import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import type { ShareSource } from "../game/geneShares";
import { researchHelp } from "../game/research";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import { isVisible } from "../game/unlock";
import type { Lang } from "../game/text";
import { DrillPanel } from "./DrillPanel";
import { EvolutionPanel } from "./EvolutionPanel";
import { GenesPanel } from "./GenesPanel";
import { RankHead } from "./RankHead";
import { RankResearch } from "./RankResearch";
import "./ResearchView.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La rubrique d'évolution qui est ouverte (ADR 0062, ADR 0134). */
  readonly part: ResearchPart;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly community: ShareSource | null;
  readonly onOrder: (order: Order) => boolean | undefined;
  readonly onOpenStore: () => void;
}

export function ResearchView(props: Props) {
  const { state, lang, part, families, community, onOrder, onOpenStore } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const drills = isVisible("militaryResearch", state.tier);
  const help = researchHelp(part, state, families);
  const said =
    help === null ? null : { text: tutorialText(t(help.text), t), gesture: help.gesture };

  return (
    <section className="research" data-testid="research-view">
      <div className="research-body" data-testid={`research-${part}`}>
        {part === "cell" && (
          <EvolutionPanel
            state={state}
            lang={lang}
            onOrder={onOrder}
            onOpenStore={onOpenStore}
            title={t("research.title.cell")}
            help={said}
          />
        )}
        {part === "troops" && (
          <>
            {drills ? (
              <DrillPanel
                {...{ state, lang, onOrder, onOpenStore }}
                title={t("research.title.troops")}
              />
            ) : (
              <RankHead state={state} lang={lang} />
            )}
            <RankResearch state={state} lang={lang} onOrder={onOrder} onOpenStore={onOpenStore} />
          </>
        )}
        {part === "genes" && said !== null && (
          <GenesPanel
            state={state}
            lang={lang}
            families={families}
            community={community}
            title={t("research.title.genes")}
            help={said}
            onOrder={onOrder}
            onOpenStore={onOpenStore}
          />
        )}
      </div>
    </section>
  );
}
