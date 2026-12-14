import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { useId, useState } from "react";
import { helpOnVisit, researchHelp, toggleHelp } from "../game/research";
import type { OpenHelp, ResearchPart } from "../game/research";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CompanionPanel } from "./CompanionPanel";
import { DrillPanel } from "./DrillPanel";
import { EvolutionPanel } from "./EvolutionPanel";
import { GenesPanel } from "./GenesPanel";
import { HelpFold } from "./HelpFold";
import { OrganelleIcon } from "./icons";
import { PageHead } from "./PageHead";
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
 * de la cellule, la recherche militaire, les gènes et le compagnon : une rubrique à la fois,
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
  const nucleus = state.organelles.nucleus;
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
        <div className="research-head">
          <PageHead title={t(`research.title.${part}`)} />
          {help !== null && (
            <HelpFold
              lang={lang}
              text={t(help.text)}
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
              data-testid="research-nucleus"
              onClick={() => {
                onOpenOrganelle("nucleus");
              }}
            >
              <OrganelleIcon id="nucleus" />
              <span>
                <strong>{t("organelle.nucleus.name")}</strong>
                {nucleus > 0
                  ? ` · ${t("label.level")} ${String(nucleus)}`
                  : ` · ${t("research.notBuilt")}`}
              </span>
              <span className="research-lab-go">{t("research.open")} →</span>
            </button>
            {nucleus === 0 && <p className="sheet-role">{t("research.cell.needsNucleus")}</p>}
            <EvolutionPanel state={state} lang={lang} onOrder={onOrder} onOpenStore={onOpenStore} />
          </>
        )}
        {part === "troops" && (
          <DrillPanel state={state} lang={lang} onOrder={onOrder} onOpenStore={onOpenStore} />
        )}
        {part === "genes" && (
          <GenesPanel state={state} lang={lang} families={families} onOrder={onOrder} />
        )}
        {part === "companion" && <CompanionPanel state={state} lang={lang} onOrder={onOrder} />}
      </div>
    </section>
  );
}
