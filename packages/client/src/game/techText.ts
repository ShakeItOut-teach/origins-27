import { techPercent } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
import type { Fact } from "./facts";
import { changeFact } from "./statFacts";
import { translate } from "./text";
import type { Lang } from "./text";

const RULES = BALANCE.alliance;

function techEffect(lang: Lang, tech: AllianceTechId, level: number): string {
  const data = RULES.techs[tech];
  const percent = techPercent(tech, level);
  const first = data.stats[0];
  const name =
    first === undefined
      ? translate(lang, "stat.reinforcements")
      : data.stats.length > 1
        ? translate(lang, "stat.production")
        : translate(lang, `stat.${first}`);
  return translate(lang, percent > 0 ? "alliance.techUp" : "alliance.techDown")
    .replace("{stat}", name)
    .replace("{n}", String(Math.abs(percent)));
}

export function techFact(lang: Lang, tech: AllianceTechId, level: number): Fact {
  const now = Math.max(1, level);
  const next = level === 0 ? now : Math.min(RULES.tech.maxLevel, level + 1);
  return changeFact(lang, techEffect(lang, tech, now), techEffect(lang, tech, next));
}
