import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useId, useState } from "react";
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
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
}

/**
 * Les rubriques d'évolution (ADR 0134 : sous la lame de la Cellule, le Compagnon dans Héros).
 * Les évolutions de la cellule, la recherche militaire (les rangs des cellules filles, puis les
 * pouvoirs), les gènes et le compagnon : une rubrique à la fois, choisie dans la rangée des
 * rubriques de l'onglet (ADR 0062).
 */
export function ResearchView({ state, lang, part, families, onOrder, onOpenStore }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  // L'aide repliée de la rubrique se referme quand on change de rubrique : l'état est remis à
  // jour pendant le rendu, sans attendre un effet (`helpOnVisit`).
  const [helpOpen, setHelpOpen] = useState<OpenHelp>(null);
  const shownHelp = helpOnVisit(helpOpen, part);
  if (shownHelp !== helpOpen) setHelpOpen(shownHelp);
  const helpId = useId();
  const help = researchHelp(part, state, families);

  return (
    <section className="research" data-testid="research-view">
      <div className="research-body" data-testid={`research-${part}`}>
        {part !== "cell" && (
          <div className="research-head">
            <PageHead title={t(`research.title.${part}`)} />
            {help !== null && (
              <HelpFold
                lang={lang}
                text={tutorialText(t(help.text), t)}
                open={shownHelp === part}
                onToggle={() => {
                  setHelpOpen(toggleHelp(shownHelp, part));
                }}
                id={helpId}
                gesture={help.gesture}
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
            help={
              help === null ? null : { text: tutorialText(t(help.text), t), gesture: help.gesture }
            }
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
        {part === "genes" && (
          <GenesPanel state={state} lang={lang} families={families} onOrder={onOrder} />
        )}
        {part === "companion" && <CompanionPanel state={state} lang={lang} onOrder={onOrder} />}
      </div>
    </section>
  );
}
