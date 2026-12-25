import { techBonus } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { AllianceTechId, TextKey } from "@o27/data";
import type { Fact } from "./facts";
import { changeFact } from "./statFacts";
import { translate } from "./text";
import type { Lang } from "./text";

const RULES = BALANCE.alliance;

const COOPERATION: Readonly<Partial<Record<AllianceTechId, TextKey>>> = {
  reinforcements: "stat.reinforcements",
  donations: "gain.donations",
  helping: "stat.help",
};

function techName(tech: AllianceTechId): TextKey {
  const { stats } = RULES.techs[tech];
  const [first] = stats;
  if (first === undefined) return COOPERATION[tech] ?? `alliance.tech.${tech}.name`;
  return stats.length > 1 ? "stat.production" : `stat.${first}`;
}

function techEffect(lang: Lang, tech: AllianceTechId, level: number): string {
  const bonus = techBonus(tech, level);
  const change = bonus > 0 ? "alliance.techUp" : "alliance.techDown";
  return translate(lang, tech === "donations" ? "alliance.techMore" : change)
    .replace("{stat}", translate(lang, techName(tech)))
    .replace("{n}", String(Math.abs(bonus)));
}

export function techFact(lang: Lang, tech: AllianceTechId, level: number): Fact {
  const now = Math.max(1, level);
  const next = level === 0 ? now : Math.min(RULES.tech.maxLevel, level + 1);
  return changeFact(lang, techEffect(lang, tech, now), techEffect(lang, tech, next));
}
