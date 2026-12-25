import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useMemo } from "react";
import { drillLegend } from "../game/drillFacts";
import { chosenNode, drillTree } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { arrivalLegend } from "../game/sheetLegend";
import { useArrived } from "../game/pageFrame";
import { ArrivalGains } from "./ArrivalGains";
import { DrillDetail } from "./DrillDetail";
import { IconLegend, LegendButton } from "./IconLegend";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { PageHead } from "./PageHead";
import { useTreeChoice } from "../game/treeChoice";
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
  const chosenId = chosen?.id ?? null;
  const arrived = useArrived();
  const legend = useLegend("legendDrills");
  const shown = legend.open;
  const entries = useMemo(
    () =>
      shown && chosenId !== null
        ? arrivalLegend(state, arrived, lang, drillLegend(state, lang, chosenId))
        : [],
    [shown, chosenId, arrived, state, lang],
  );
  const help = <LegendButton legend={legend} label={translate(lang, "legend.open")} />;
  return (
    <>
      <div className="research-head">
        <PageHead title={title} help={arrived === null ? null : help} />
      </div>
      {arrived !== null && (
        <IconLegend
          {...{ legend, entries }}
          label={translate(lang, "legend.title")}
          lead={<ArrivalGains {...{ state, lang }} />}
        />
      )}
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
