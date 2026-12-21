/**
 * Les pouvoirs militaires en icônes et en chiffres (G-60) : les icônes de ce que le pouvoir change,
 * dessinées comme pour une évolution (G-04, `statFact`), ce qu'il donne, puis le chevron
 * « ensuite » et ce que donnera le niveau suivant. La phrase d'avant (« Attaque : +4 % → +6 % »)
 * reste à voix haute.
 */
import { drillBonus, drillOffer, orderNeeds } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { DrillId } from "@o27/data";
import { factIcons, legendOf } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { costLineIcons, rankPriceIcons } from "./priceIcons";
import { drillEffect, shownSteps, signedPercent } from "./researchTree";
import { statFact } from "./statFacts";
import type { Lang } from "./text";

export function drillFact(state: PlayerState, lang: Lang, id: DrillId): Fact {
  const level = state.drills[id];
  const stat = BALANCE.drills.powers[id].stat;
  const upper = drillOffer(state, id).blocked === "maxLevel" ? null : drillBonus(id, level + 1);
  const { now, next } = shownSteps(drillBonus(id, level), upper);
  return statFact(
    drillEffect(state, lang, id),
    stat,
    signedPercent(lang, now),
    next === null ? undefined : signedPercent(lang, next),
  );
}

/**
 * La fiche d'un pouvoir montre-t-elle son prix ? Seulement si rien ne le bloque et que le
 * Réticulum, où l'on s'entraîne, est bâti. Lu par la fiche et par la légende de son « ? ».
 */
export function drillPriceShown(state: PlayerState, id: DrillId): boolean {
  return drillOffer(state, id).blocked === null && orderNeeds(state, "drill").length === 0;
}

/**
 * La légende du « ? » de la page des pouvoirs : les icônes du pouvoir montré, son prix seulement
 * quand la fiche le montre (le Réticulum bâti, rien ne bloque), puis le prix et la durée du rang
 * suivant des cellules filles, plus bas dans la même page. Une fois chacune.
 */
export function drillLegend(state: PlayerState, lang: Lang, id: DrillId): LegendEntry[] {
  return legendOf(lang, [
    ...factIcons([drillFact(state, lang, id)]),
    ...(drillPriceShown(state, id) ? costLineIcons(drillOffer(state, id).cost, false) : []),
    ...rankPriceIcons(state),
  ]);
}
