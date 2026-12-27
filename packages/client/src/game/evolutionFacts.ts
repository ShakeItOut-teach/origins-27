/**
 * Les évolutions dites en icônes et en chiffres (G-60) : celle qui s'exprime, et la légende du « ? »
 * de la page, qui nomme chaque icône montrée (le temps, l'accélérateur, le prix, le niveau, l'effet)
 * et aucune autre.
 */
import { boostChoices } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { EVOLUTION_IDS } from "@o27/data";
import type { EvolutionId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { evolutionPriceIcons } from "./priceIcons";
import { evolutionLook } from "./researchTree";
import { STAT_WORDS, evolutionEffectFact } from "./statFacts";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

/** L'évolution qui s'exprime : son nom, le niveau visé, le temps qui reste et l'heure de fin. */
export function runningFact(state: PlayerState, lang: Lang): Fact | null {
  const running = state.research;
  if (running === null) return null;
  const name = translate(lang, `evolution.${running.evolution}.name`);
  const holes = leftHoles(running.endsAt, state.now, lang);
  return {
    label: fillText(translate(lang, "left.research"), { name, n: running.toLevel, ...holes }),
    parts: [
      { name, level: running.toLevel },
      { icon: line("time"), text: holes.d },
      { text: holes.at },
    ],
  };
}

/**
 * La légende du « ? » des évolutions : ce qui s'exprime, l'accélérateur s'il y en a, et pour
 * l'évolution touchée son effet, son prix (quand sa fiche le montre) et son niveau.
 */
export function evolutionLegend(
  state: PlayerState,
  lang: Lang,
  chosen: EvolutionId | null,
): LegendEntry[] {
  const running = runningFact(state, lang);
  const facts: Fact[] = [
    ...(running === null ? [] : [running]),
    ...(chosen === null ? [] : [evolutionEffectFact(state, lang, chosen)]),
  ];
  const boost = boostChoices(state, "research").length > 0;
  const closed =
    chosen !== null && EVOLUTION_IDS.some((id) => evolutionLook(state, id) === "blocked");
  return legendOf(
    lang,
    [
      ...factIcons(facts),
      ...(boost ? [line("boost")] : []),
      ...(chosen === null ? [] : evolutionPriceIcons(state, lang, chosen)),
      ...(closed ? [line("lock")] : []),
      ...(chosen === null ? [] : (["level"] as const)),
    ],
    undefined,
    { ...STAT_WORDS, lock: "legend.closed" },
  );
}
