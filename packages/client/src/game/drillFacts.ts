/**
 * Les pouvoirs militaires en icônes et en chiffres (G-60) : l'icône de ce que le pouvoir change,
 * ce qu'il donne, puis le double chevron et ce que donnera le niveau suivant. La phrase d'avant
 * (« Attaque : +4 % → +6 % ») reste à voix haute.
 */
import { drillBonus, drillOffer, orderNeeds } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { DrillId, StatId } from "@o27/data";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, FactLine, LegendEntry } from "./facts";
import { costLineIcons, rankPriceIcons } from "./priceIcons";
import { drillEffect, signedPercent } from "./researchTree";
import type { Lang } from "./text";

/** L'icône de ce que change chaque pouvoir : un dessin, un seul sens (G-04). */
/** Chaque pouvoir de la table a la sienne (le test le vérifie) ; un pouvoir neuf sans dessin garde son chiffre. */
const STAT_ICONS: Partial<Readonly<Record<StatId, FactLine>>> = {
  attack: "attack",
  defense: "defense",
  losses: "fallen",
  trainTime: "time",
};

export function drillFact(state: PlayerState, lang: Lang, id: DrillId): Fact {
  const level = state.drills[id];
  const stat = BALANCE.drills.powers[id].stat;
  const now = drillBonus(id, level);
  const next = drillOffer(state, id).blocked === "maxLevel" ? null : drillBonus(id, level + 1);
  const name = STAT_ICONS[stat];
  const icon = name === undefined ? {} : { icon: line(name) };
  const parts =
    next === null || now === 0
      ? [{ ...icon, text: signedPercent(lang, next ?? now) }]
      : [
          { ...icon, text: signedPercent(lang, now) },
          { icon: line("levelUp"), text: signedPercent(lang, next) },
        ];
  return { label: drillEffect(state, lang, id), parts };
}

/**
 * La légende du « ? » de la page des pouvoirs : les icônes du pouvoir montré, son prix seulement
 * quand la fiche le montre (le Réticulum bâti, rien ne bloque), puis le prix et la durée du rang
 * suivant des cellules filles, plus bas dans la même page. Une fois chacune.
 */
export function drillLegend(state: PlayerState, lang: Lang, id: DrillId): LegendEntry[] {
  const offer = drillOffer(state, id);
  const priced = offer.blocked === null && orderNeeds(state, "drill").length === 0;
  return legendOf(lang, [
    ...factIcons([drillFact(state, lang, id)]),
    ...(priced ? costLineIcons(offer.cost, false) : []),
    ...rankPriceIcons(state),
  ]);
}
