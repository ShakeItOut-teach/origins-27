/**
 * La clé d'un combat : la phrase qui dit pourquoi il a tourné ainsi, et ce qui aurait suffi.
 * La même dans le rapport entier (`BattleSheet`) et dans le récit (ADR 0144). Aucun hasard :
 * l'écart dit tout, et c'est le juge du moteur (`battleAdvice`) qui le donne.
 */
import { battleAdvice } from "@o27/core";
import type { Battle } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { fillText } from "./researchTree";
import { formatCount, pluralForm } from "./text";
import type { Lang } from "./text";

export interface BattleKey {
  readonly key: string;
  readonly tips: readonly string[];
}

/** `t` traduit : le récit lui fait dire les mots de la terre ferme quand il le faut. */
export function battleKey(lang: Lang, battle: Battle, t: (key: TextKey) => string): BattleKey {
  const n = (value: number): string => formatCount(value, lang);
  const advice = battleAdvice(battle);
  const raid = battle.mine === "attacker";
  // Une attaque perdue : ce qui manquait pour passer, pas l'écart (à égalité, la garde tient).
  const gap = !advice.won && raid ? advice.missing : advice.margin;
  const key = fillText(t(`battle.key.${raid ? "raid" : "defense"}${advice.won ? "Won" : "Lost"}`), {
    a: n(battle.attacker.total),
    d: n(battle.defender.total),
    m: n(gap),
    p: advice.marginPercent,
  });
  const tips: string[] = [];
  if (!advice.won && advice.troop !== null) {
    const form = pluralForm(advice.troopCount, lang);
    tips.push(
      fillText(t(`battle.advice.${raid ? "troops" : "home"}.${form}`), {
        n: n(advice.troopCount),
        troop: t(`troop.${advice.troop}.name`),
      }),
    );
  }
  if (!advice.won && advice.troop === null && !raid) tips.push(t("battle.advice.none"));
  if (advice.strikeWouldWin) {
    tips.push(fillText(t("battle.advice.strike"), { p: BALANCE.rivals.raid.strikeAttackPercent }));
  }
  return { key, tips };
}
