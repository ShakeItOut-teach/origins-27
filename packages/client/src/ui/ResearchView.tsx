import { genomeLevel } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { useId, useState } from "react";
import { helpOnVisit, researchHelp, researchParts, toggleHelp } from "../game/research";
import type { OpenHelp, ResearchPart } from "../game/research";
import { translate } from "../game/text";
import { tutorialText } from "../game/tutorial";
import type { Lang } from "../game/text";
import { CompanionPanel } from "./CompanionPanel";
import { DrillPanel } from "./DrillPanel";
import { EvolutionPanel } from "./EvolutionPanel";
import { GenesPanel } from "./GenesPanel";
import { HelpFold } from "./HelpFold";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { PageHead } from "./PageHead";
import { RankResearch } from "./RankResearch";
import "./ResearchView.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** La rubrique de l'onglet Évoluer qui est ouverte (ADR 0062). */
  readonly part: ResearchPart;
  /** Les familles de gènes ne se montrent qu'à leur palier. */
  readonly families: boolean;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
  /** Ouvre la fiche d'un organite, sur la cellule. */
  readonly onOpenOrganelle: (id: OrganelleId) => void;
}

/**
 * L'onglet Évoluer : tout ce qui fait évoluer l'organisme, au même endroit. Les évolutions
 * de la cellule, la recherche militaire (les rangs des cellules filles, puis les pouvoirs), les
 * gènes et le compagnon : une rubrique à la fois,
 * choisie dans la rangée des rubriques de l'onglet (ADR 0062).
 */
export function ResearchView({
  state,
  lang,
  part,
  families,
  onOrder,
  onOpenStore,
  onOpenOrganelle,
}: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  // Les évolutions s'expriment au Plasmide (ADR 0104, décision 5A).
  const plasmid = genomeLevel(state);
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
        <div
          className={
            researchParts(state.tier).length > 1 ? "research-head" : "research-head is-alone"
          }
        >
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
        {part === "cell" && (
          <>
            <button
              type="button"
              className="research-lab"
              data-testid="research-plasmid"
              onClick={() => {
                onOpenOrganelle("plasmid");
              }}
            >
              <OrganelleGlyph id="plasmid" />
              <span>
                <strong>{t("organelle.plasmid.name")}</strong>
                {plasmid > 0
                  ? ` · ${t("label.level")} ${String(plasmid)}`
                  : ` · ${t("research.notBuilt")}`}
              </span>
              <span className="research-lab-go">{t("research.open")} →</span>
            </button>
            <EvolutionPanel state={state} lang={lang} onOrder={onOrder} onOpenStore={onOpenStore} />
          </>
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
