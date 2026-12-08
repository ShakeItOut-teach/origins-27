/**
 * Les chiffres des règles du combat écrits sur la fiche de combat : ceux que le moteur applique
 * à force égale (arrondis au point), pas ceux de l'équilibrage avant arrondi (ADR 0080,
 * décision 4 : la défense perd 15,5 %, arrondi à 16).
 */
import { combatLossPercent } from "@o27/core";
import { BALANCE } from "@o27/data";

export type BattleRuleNumbers = Readonly<Record<"a" | "d" | "min" | "max", string>>;

export function battleRuleNumbers(): BattleRuleNumbers {
  const combat = BALANCE.rivals.combat;
  return {
    a: String(combatLossPercent(combat.attackerLossPercent, 1, 1)),
    d: String(combatLossPercent(combat.defenderLossPercent, 1, 1)),
    min: String(combat.minLossPercent),
    max: String(combat.maxLossPercent),
  };
}
