import {
  allianceGains,
  allianceView,
  donationPoints,
  isOfficer,
  techLevel,
  techThreshold,
} from "@o27/core";
import type { AllianceGain, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { AllianceTechId, TextKey } from "@o27/data";
import { legendOf, line, percent, signed } from "./facts";
import type { Fact, FactLine, LegendEntry } from "./facts";
import { fillText, formatCount, formatShort, localeOf, translate } from "./text";
import type { Lang } from "./text";

const RULES = BALANCE.alliance;
const TOP = RULES.tech.maxLevel;

export interface TechGauge {
  readonly level: number;
  readonly maxed: boolean;
  readonly points: number;
  readonly need: number;
}

export function techGauge(total: number): TechGauge {
  const level = techLevel(total);
  const from = techThreshold(level);
  return {
    level,
    maxed: level >= TOP,
    points: total - from,
    need: techThreshold(level + 1) - from,
  };
}

export interface GaugeParts {
  readonly full: number;
  readonly added: number;
}

const share = (value: number, need: number): number =>
  need <= 0 ? 1 : Math.min(1, Math.max(0, value / need));

export function gaugeParts({ points, need }: TechGauge, adding: number, fresh = 0): GaugeParts {
  const full = share(points - fresh, need);
  const reach = share(points + adding, need);
  return { full, added: Math.max(0, reach - full) };
}

const statName: Readonly<Record<AllianceGain["id"], TextKey>> = {
  production: "stat.production",
  storage: "stat.storage",
  attack: "stat.attack",
  defense: "stat.defense",
  reinforcements: "stat.reinforcements",
  carry: "stat.carry",
  upkeep: "stat.upkeep",
  buildTime: "stat.buildTime",
  travelTime: "stat.travelTime",
};

function gainIcon(gain: AllianceGain): FactLine {
  switch (gain.id) {
    case "production":
    case "storage":
      return gain.resource;
    case "attack":
    case "defense":
      return gain.id;
    case "reinforcements":
      return "ally";
    case "carry":
      return "loot";
    case "upkeep":
      return "sugar";
    case "buildTime":
    case "travelTime":
      return "time";
  }
}

function gainText(lang: Lang, gain: AllianceGain): string {
  const say = (key: TextKey, n: string): string => fillText(translate(lang, key), { n });
  switch (gain.id) {
    case "production":
    case "upkeep":
      return say("alliance.give.perHour", formatShort(Math.abs(gain.amount), lang));
    case "storage":
    case "carry":
      return say("amount.plus", formatShort(gain.amount, lang));
    case "attack":
    case "defense":
    case "reinforcements":
      return signed(lang, gain.amount);
    case "buildTime":
    case "travelTime":
      return say("alliance.give.minutes", formatCount(Math.abs(gain.amount), lang));
  }
}

function gainName(lang: Lang, gain: AllianceGain): string {
  if (gain.id === "storage") return translate(lang, `gain.storage.${gain.resource}`);
  if (gain.id === "production") return translate(lang, `resource.${gain.resource}`);
  return translate(lang, statName[gain.id]);
}

export function gainFacts(
  state: PlayerState,
  tech: AllianceTechId,
  level: number,
  lang: Lang,
): readonly Fact[] {
  const promised = RULES.techs[tech].percentPerLevel * level;
  return allianceGains(state, tech, level).map((gain) => {
    const text =
      gain.amount === 0
        ? signed(lang, promised, percent(lang, Math.abs(promised)))
        : gainText(lang, gain);
    return {
      label: fillText(translate(lang, "fact.amount"), { what: gainName(lang, gain), n: text }),
      parts: [{ icon: line(gainIcon(gain)), text }],
    };
  });
}

export function advisedTimes(lang: Lang): string {
  const n = (RULES.donation.recommendedPercent / 100).toLocaleString(localeOf(lang));
  return fillText(translate(lang, "alliance.give.times"), { n });
}

export function canAdvise(state: PlayerState, tech: AllianceTechId): boolean {
  const view = allianceView(state);
  if (view === null || !isOfficer(state)) return false;
  return view.recommended !== tech && techLevel(view.tech[tech]) < TOP;
}

export function donationLegend(
  state: PlayerState,
  tech: AllianceTechId,
  lang: Lang,
): LegendEntry[] {
  const time = allianceGains(state, tech, 1).find(
    (gain) => gain.id === "buildTime" || gain.id === "travelTime",
  );
  const icons = [
    line("credits"),
    ...(time === undefined ? [] : [line("time")]),
    ...(canAdvise(state, tech) ? [line("officer")] : []),
  ];
  const entries = legendOf(lang, icons, undefined, {
    credits: "alliance.give.credits",
    time: time?.id === "buildTime" ? "alliance.give.buildTime" : "alliance.give.travelTime",
    officer: "alliance.give.officer",
  });
  const advised = allianceView(state)?.recommended ?? null;
  if (advised === null) return entries;
  const text = fillText(translate(lang, "alliance.give.advised"), {
    n: RULES.donation.points,
    m: donationPoints(state, advised),
  });
  const mark = advisedTimes(lang);
  return [...entries, { id: "advised", icon: null, mark, look: "donation-times", text }];
}

export function openingTech(state: PlayerState, ids: readonly AllianceTechId[]): AllianceTechId {
  const [first] = ids;
  const advised = allianceView(state)?.recommended ?? first;
  if (advised === undefined) throw new Error("aucune recherche d'alliance");
  return advised;
}
