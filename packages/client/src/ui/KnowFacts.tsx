import type { TextKey, TutorialId } from "@o27/data";
import { useMemo } from "react";
import { factIcons, legendOf } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { KNOW_WORDS, knowFacts } from "../game/tutorialKnow";
import { useLegend } from "../game/useLegend";
import { FactView } from "./FactView";
import { IconLegend, LegendButton } from "./IconLegend";

/**
 * Ce qu'il faut savoir, en icônes et en chiffres (G-60, ADR 0147) : les faits du tuto, leur « ? »
 * qui ouvre la légende sur place, puis la phrase courte, en ligne d'astuce. Chargé à la demande :
 * « À savoir » ne paraît qu'un tuto fini (règle F-15).
 */
export function KnowFacts({ lang, id }: { readonly lang: Lang; readonly id: TutorialId }) {
  const t = (key: TextKey): string => translate(lang, key);
  const legend = useLegend("legendKnow");
  const facts = useMemo(() => knowFacts(id, lang), [id, lang]);
  if (facts.length === 0) return null;
  // La légende ne se calcule qu'ouverte (F-16).
  const entries = legend.open ? legendOf(lang, factIcons(facts), t, KNOW_WORDS) : [];
  return (
    <>
      <p className="tuto-facts" data-testid="tuto-facts">
        {facts.map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
        <LegendButton legend={legend} label={t("legend.open")} />
      </p>
      <IconLegend legend={legend} label={t("legend.title")} entries={entries} />
    </>
  );
}
