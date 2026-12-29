import type { PlayerState } from "@o27/core";
import type { Gesture, Order } from "@o27/data";
import { useMemo, useState } from "react";
import { evolutionLegend, runningFact } from "../game/evolutionFacts";
import { useFocusBack } from "../game/focusBack";
import { chosenNode, evolutionTree } from "../game/researchTree";
import { useArrived } from "../game/pageFrame";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { BoostTools } from "./BoostTools";
import { EvolutionDetail } from "./EvolutionDetail";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchHead } from "./ResearchHead";
import { ResearchTree } from "./ResearchTree";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean | undefined;
  readonly onOpenStore: () => void;
  /** Le titre de la rubrique, lu à voix haute (ADR 0128). */
  readonly title: string;
  /**
   * L'aide de la rubrique, dite sous la légende du « ? », et son geste compté (C-17) ; rien tant
   * qu'elle n'existe pas : le « ? » n'ouvre alors que la légende des icônes.
   */
  readonly help: { readonly text: string; readonly gesture: Gesture } | null;
}

export function EvolutionPanel({ state, lang, onOrder, onOpenStore, title, help }: Props) {
  const [touched, setTouched] = useTreeChoice("evolutions");
  const tree = evolutionTree(state, lang);
  const chosen = chosenNode(tree, touched);
  const gesture = help?.gesture ?? "legendResearch";
  const legend = useLegend(gesture);
  const arrived = useArrived() !== null;
  const own = () => evolutionLegend(state, lang, chosen?.id ?? null);
  const text = help !== null && <p>{help.text}</p>;
  const [root, worked] = useFocusBack();
  const [starts, setStarts] = useState(0);
  const runLine = useMemo(() => runningFact(state, lang), [state, lang]);
  return (
    <div className="evolutions" data-testid="evolutions" ref={root} tabIndex={-1}>
      <ResearchHead {...{ state, lang, title }} gesture={gesture} helped={arrived} own={own}>
        {text}
      </ResearchHead>
      {runLine !== null && (
        <p className="sheet-building" data-testid="research">
          <FactView fact={runLine} />
        </p>
      )}
      <BoostTools
        key={starts}
        {...{ state, lang }}
        target="research"
        onOrder={(order) => {
          const accepted = onOrder(order);
          worked(true);
          return accepted;
        }}
      />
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
          onOrder={(order) => {
            if (onOrder(order) !== false) setStarts((n) => n + 1);
          }}
          onOpenStore={onOpenStore}
          onChoose={(id) => {
            setTouched(id);
            worked(true);
          }}
          help={
            arrived
              ? null
              : {
                  button: <LegendButton legend={legend} label={translate(lang, "legend.open")} />,
                  panel: (
                    <IconLegend
                      legend={legend}
                      label={translate(lang, "legend.title")}
                      entries={legend.open ? own() : []}
                    >
                      {text}
                    </IconLegend>
                  ),
                }
          }
        />
      )}
    </div>
  );
}
