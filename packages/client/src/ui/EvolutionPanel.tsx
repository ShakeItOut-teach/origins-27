import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Gesture, Order, TextKey } from "@o27/data";
import { useMemo } from "react";
import { factIcons, legendOf } from "../game/facts";
import type { Fact } from "../game/facts";
import { chosenNode, evolutionTree } from "../game/researchTree";
import { leftHoles } from "../game/doneAt";
import { evolutionPriceIcons } from "../game/priceIcons";
import { evolutionEffectFact } from "../game/statFacts";
import { fillText, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EvolutionDetail } from "./EvolutionDetail";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { PageHead } from "./PageHead";
import { useTreeChoice } from "../game/treeChoice";
import { ResearchTree } from "./ResearchTree";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
  readonly onOpenStore: () => void;
  /** Le titre de la rubrique, lu à voix haute (ADR 0128). */
  readonly title: string;
  /**
   * L'aide de la rubrique, dite sous la légende du « ? », et son geste compté (C-17) ; rien tant
   * qu'elle n'existe pas : le « ? » n'ouvre alors que la légende des icônes.
   */
  readonly help: { readonly text: string; readonly gesture: Gesture } | null;
}

/** L'évolution qui s'exprime : son nom, le niveau visé, le temps qui reste et l'heure de fin. */
function runningFact(state: PlayerState, lang: Lang): Fact | null {
  const running = state.research;
  if (running === null) return null;
  const name = translate(lang, `evolution.${running.evolution}.name`);
  const holes = leftHoles(running.endsAt, state.now, lang);
  return {
    label: fillText(translate(lang, "left.research"), { name, n: running.toLevel, ...holes }),
    parts: [
      { name, level: running.toLevel },
      { icon: { kind: "line", name: "time" }, text: holes.d },
      { text: holes.at },
    ],
  };
}

/**
 * Dans le Noyau : les évolutions de la cellule, dessinées en arbre. Le Noyau est le tronc, une
 * branche par famille, un médaillon par évolution. Toucher un médaillon montre son détail
 * dessous. Ce qui s'exprime, l'accélérer et l'effet se disent en icônes et en chiffres ; le « ? »
 * ouvre leur légende, et l'aide de la rubrique (G-60).
 */
export function EvolutionPanel({ state, lang, onOrder, onOpenStore, title, help }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [touched, setTouched] = useTreeChoice("evolutions");
  const running = state.research;
  const tree = evolutionTree(state, lang);
  const chosen = chosenNode(tree, touched);
  const runLine = useMemo(() => runningFact(state, lang), [state, lang]);
  const boostTime = formatAway(BALANCE.boost.minutes * 60_000, lang);
  const boostLabel = fillText(t("tree.boost"), { t: boostTime, n: state.boosts });
  const legend = useLegend(help?.gesture ?? "legendResearch");
  const shown = legend.open;
  const chosenId = chosen?.id ?? null;
  const entries = useMemo(() => {
    if (!shown) return [];
    const facts: Fact[] = [
      ...(runLine === null ? [] : [runLine]),
      ...(chosenId === null ? [] : [evolutionEffectFact(state, lang, chosenId)]),
    ];
    const boost = running !== null && state.boosts > 0;
    return legendOf(lang, [
      ...factIcons(facts),
      ...(boost ? [{ kind: "line", name: "boost" } as const] : []),
      ...(chosenId !== null ? evolutionPriceIcons(state, lang, chosenId) : []),
      ...(chosenId !== null ? (["level"] as const) : []),
    ]);
  }, [shown, runLine, chosenId, state, lang, running]);
  return (
    <div className="evolutions" data-testid="evolutions">
      <div className="research-head">
        <PageHead title={title} />
        <LegendButton legend={legend} label={t("legend.open")} />
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
        {help !== null && <p>{help.text}</p>}
      </IconLegend>
      {runLine !== null && (
        <p className="sheet-building" data-testid="research">
          <FactView fact={runLine} />
        </p>
      )}
      {running !== null && state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet research-boost"
          data-testid="boost-research"
          aria-label={boostLabel}
          onClick={() => {
            onOrder({ type: "useBoost", target: "research" });
          }}
        >
          {t("action.boostShort")}
          <FactView
            fact={{
              label: boostLabel,
              parts: [
                { icon: { kind: "line", name: "time" }, text: boostTime },
                { icon: { kind: "line", name: "boost" }, text: String(state.boosts) },
              ],
            }}
          />
        </button>
      )}
      <UndoButton state={state} lang={lang} target="research" onOrder={onOrder} />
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
          onOrder={onOrder}
          onOpenStore={onOpenStore}
        />
      )}
    </div>
  );
}
