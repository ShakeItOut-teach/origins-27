/**
 * La clé d'un combat : la phrase qui dit pourquoi il a tourné ainsi, et ce qui aurait suffi.
 * La même dans le rapport entier (`BattleSheet`) et dans le récit (ADR 0144), où elle se montre
 * en icônes et en chiffres (ADR 0146, G-60). Aucun hasard : l'écart dit tout, et c'est le juge du
 * moteur (`battleAdvice`) qui le donne.
 */
import { battleAdvice } from "@o27/core";
import type { Battle } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { WALL, line, percent, signed, troopIcon } from "./facts";
import type { Fact, FactPart } from "./facts";
import { fillText } from "./researchTree";
import { formatCount, pluralForm } from "./text";
import type { Lang } from "./text";

export interface BattleKey {
  readonly key: string;
  readonly tips: readonly string[];
  /** L'écart, à l'écran : votre avance (+), ou ce qui vous manquait (−), et sa part en raid gagné. */
  readonly gap: readonly FactPart[];
  /** Les mêmes conseils que `tips`, en faits : leur phrase, et leurs icônes. */
  readonly facts: readonly Fact[];
}

/** `t` traduit : le récit lui fait dire les mots de la terre ferme quand il le faut. */
export function battleKey(lang: Lang, battle: Battle, t: (key: TextKey) => string): BattleKey {
  const n = (value: number): string => formatCount(value, lang);
  const advice = battleAdvice(battle);
  const raid = battle.mine === "attacker";
  // Une attaque perdue : ce qui manquait pour passer, pas l'écart (à égalité, la garde tient).
  const gapValue = !advice.won && raid ? advice.missing : advice.margin;
  const outcome = advice.won ? "Won" : "Lost";
  const key = fillText(t(`battle.key.${raid ? "raid" : "defense"}${outcome}`), {
    a: n(battle.attacker.total),
    d: n(battle.defender.total),
    m: n(gapValue),
    p: advice.marginPercent,
  });
  const gap: FactPart[] = [
    { icon: line("gap"), text: signed(lang, advice.won ? gapValue : -gapValue) },
    ...(advice.won && raid ? [{ text: percent(lang, advice.marginPercent) }] : []),
  ];
  const facts: Fact[] = [];
  if (!advice.won && advice.troop !== null) {
    const form = pluralForm(advice.troopCount, lang);
    facts.push({
      label: fillText(t(`battle.advice.${raid ? "troops" : "home"}.${form}`), {
        n: n(advice.troopCount),
        troop: t(`troop.${advice.troop}.name`),
      }),
      parts: [
        { icon: line("gap") },
        { icon: troopIcon(advice.troop), text: signed(lang, advice.troopCount) },
      ],
    });
  }
  if (!advice.won && advice.troop === null && !raid) {
    facts.push({
      label: t("battle.advice.none"),
      parts: [{ icon: line("gap") }, { icon: line("cells") }, { icon: WALL }],
    });
  }
  if (advice.strikeWouldWin) {
    const p = BALANCE.rivals.raid.strikeAttackPercent;
    facts.push({
      label: fillText(t("battle.advice.strike"), { p }),
      parts: [
        { icon: line("gap") },
        { icon: line("strike"), text: signed(lang, p, percent(lang, p)) },
      ],
    });
  }
  return { key, tips: facts.map((fact) => fact.label), gap, facts };
}
