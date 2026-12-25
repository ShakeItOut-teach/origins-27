import { techPercent } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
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

export function techLine(lang: Lang, tech: AllianceTechId, level: number, maxed: boolean): string {
  if (level === 0) return techEffect(lang, tech, 1);
  if (maxed) return techEffect(lang, tech, level);
  return translate(lang, "alliance.techNext")
    .replace("{now}", techEffect(lang, tech, level))
    .replace("{next}", techEffect(lang, tech, level + 1));
}
