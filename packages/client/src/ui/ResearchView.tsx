import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useId, useState } from "react";
import type { ShareSource } from "../game/geneShares";
import { helpOnVisit, researchHelp, toggleHelp } from "../game/research";
import type { OpenHelp, ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import type { Lang } from "../game/text";
import { CompanionPanel } from "./CompanionPanel";
import { DrillPanel } from "./DrillPanel";
import { EvolutionPanel } from "./EvolutionPanel";
import { GenesPanel } from "./GenesPanel";
import { HelpFold } from "./HelpFold";
import { PageHead } from "./PageHead";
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
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Les rubriques d'évolution (ADR 0134 : sous la lame de la Cellule, le Compagnon dans Héros).
 * Les évolutions de la cellule, la recherche militaire (les rangs des cellules filles, puis les
 * pouvoirs), les gènes et le compagnon : une rubrique à la fois, choisie dans la rangée des
 * rubriques de l'onglet (ADR 0062).
 */
export function ResearchView(props: Props) {
  const { state, lang, part, families, community, onOrder, onOpenStore } = props;
  const t = (key: TextKey): string => translate(lang, key);
  // L'aide repliée de la rubrique se referme quand on change de rubrique : l'état est remis à
  // jour pendant le rendu, sans attendre un effet (`helpOnVisit`).
  const [helpOpen, setHelpOpen] = useState<OpenHelp>(null);
  const shownHelp = helpOnVisit(helpOpen, part);
  if (shownHelp !== helpOpen) setHelpOpen(shownHelp);
  const helpId = useId();
  const help = researchHelp(part, state, families);
  const said =
    help === null ? null : { text: tutorialText(t(help.text), t), gesture: help.gesture };

  return (
    <section className="research" data-testid="research-view">
      <div className="research-body" data-testid={`research-${part}`}>
        {part !== "cell" && part !== "genes" && (
          <div className="research-head">
            <PageHead title={t(`research.title.${part}`)} />
            {said !== null && (
              <HelpFold
                lang={lang}
                text={said.text}
                open={shownHelp === part}
                onToggle={() => {
                  setHelpOpen(toggleHelp(shownHelp, part));
                }}
                id={helpId}
                gesture={said.gesture}
              />
            )}
          </div>
        )}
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
            {/*
             * L'arbre d'abord, et sa fiche collée en bas avec le bouton et le coût, sans défiler
             * (ADR 0085). Les niveaux des cellules filles suivent : placés au-dessus, ils
             * repousseraient l'arbre sous la fiche. Elle ne colle que dans son arbre : rien
             * de ce qui suit ne passe dessous.
             */}
            <DrillPanel state={state} lang={lang} onOrder={onOrder} onOpenStore={onOpenStore} />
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
          />
        )}
        {part === "companion" && <CompanionPanel state={state} lang={lang} onOrder={onOrder} />}
      </div>
    </section>
  );
}
