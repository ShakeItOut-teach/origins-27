/**
 * Les pouvoirs militaires en icônes et en chiffres (G-60) : l'icône de ce que le pouvoir change,
 * ce qu'il donne, puis le double chevron et ce que donnera le niveau suivant. La phrase d'avant
 * (« Attaque : +4 % → +6 % ») reste à voix haute.
 */
import { drillBonus, drillOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { DrillId, StatId } from "@o27/data";
import { costFacts } from "./cellFacts";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, FactLine, LegendEntry } from "./facts";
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

/** La légende du « ? » des pouvoirs : les icônes du pouvoir montré et de son prix, une fois. */
export function drillLegend(state: PlayerState, lang: Lang, id: DrillId): LegendEntry[] {
  const offer = drillOffer(state, id);
  return legendOf(
    lang,
    factIcons([
      drillFact(state, lang, id),
      ...(offer.blocked === null ? costFacts(lang, offer.cost) : []),
    ]),
  );
}
