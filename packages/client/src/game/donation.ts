import {
  allianceGains,
  allianceView,
  donationPoints,
  recommendRefusal,
  techLevel,
  techBonus,
  techThreshold,
} from "@o27/core";
import type { AllianceGain, PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, BALANCE, STAT_NAME_KEYS } from "@o27/data";
import type { AllianceTechId, TextKey } from "@o27/data";
import { factIcons, legendOf, line, percent, signed } from "./facts";
import type { Fact, FactLine, LegendEntry, LegendWords } from "./facts";
import { shareOf } from "./sliderCount";
import { STAT_ICONS } from "./statFacts";
import { fillText, formatShort, localeOf, translate } from "./text";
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

export function gaugeParts({ points, need }: TechGauge, adding: number, fresh = 0): GaugeParts {
  const full = shareOf(points - fresh, need);
  const reach = shareOf(points + adding, need);
  return { full, added: Math.max(0, reach - full) };
}

function gainIcon(gain: AllianceGain): FactLine {
  switch (gain.id) {
    case "production":
    case "storage":
      return gain.resource;
    case "attack":
    case "defense":
    case "carry":
      return STAT_ICONS[gain.id][0];
    case "reinforcements":
      return "ally";
    case "donations":
      return "give";
    case "help":
      return "aid";
    case "upkeep":
      return "sugar";
    case "buildTime":
    case "travelTime":
      return "time";
  }
}

function minutesText(lang: Lang, amount: number): string {
  const rounding = Math.abs(amount) < 10 ? 10 : 1;
  const shown = Math.round(amount * rounding) / rounding;
  return signed(lang, shown, Math.abs(shown).toLocaleString(localeOf(lang)));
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
      return say("alliance.give.minutes", minutesText(lang, gain.amount));
    case "donations":
      return say("alliance.give.perDay", String(gain.amount));
    case "help":
      return signed(lang, gain.amount, percent(lang, gain.amount));
  }
}

function gainName(gain: AllianceGain): TextKey {
  switch (gain.id) {
    case "storage":
      return `gain.storage.${gain.resource}`;
    case "production":
      return `resource.${gain.resource}`;
    case "reinforcements":
      return "stat.reinforcements";
    case "donations":
      return "alliance.give.donations";
    case "help":
      return "gain.help";
    case "upkeep":
      return "alliance.give.savedSugar";
    case "attack":
    case "defense":
    case "carry":
    case "buildTime":
    case "travelTime":
      return STAT_NAME_KEYS[gain.id];
  }
}

function isSavedTime(gain: AllianceGain): boolean {
  return gain.id === "buildTime" || gain.id === "travelTime";
}

export function gainFacts(
  state: PlayerState,
  tech: AllianceTechId,
  level: number,
  lang: Lang,
): readonly Fact[] {
  const promised = techBonus(tech, level);
  return allianceGains(state, tech, level).map((gain) => {
    const asPercent = gain.amount === 0 && !isSavedTime(gain);
    const text = asPercent
      ? signed(lang, promised, percent(lang, Math.abs(promised)))
      : gainText(lang, gain);
    const upkeep = asPercent && gain.id === "upkeep";
    const what = translate(lang, upkeep ? STAT_NAME_KEYS.upkeep : gainName(gain));
    return {
      label: fillText(translate(lang, "fact.amount"), { what, n: text }),
      parts: [{ icon: line(upkeep ? STAT_ICONS.upkeep[0] : gainIcon(gain)), text }],
    };
  });
}

export function advisedTimes(lang: Lang): string {
  const n = (RULES.donation.recommendedPercent / 100).toLocaleString(localeOf(lang));
  return fillText(translate(lang, "cut.times"), { n });
}

export function canAdvise(state: PlayerState, tech: AllianceTechId): boolean {
  return recommendRefusal(state, tech) === null && allianceView(state)?.recommended !== tech;
}

export function donationLegend(
  state: PlayerState,
  tech: AllianceTechId,
  lang: Lang,
): LegendEntry[] {
  const view = allianceView(state);
  const level = Math.max(1, techLevel(view?.tech[tech] ?? 0));
  const gains = factIcons(gainFacts(state, tech, level, lang));
  const advise: readonly FactLine[] = canAdvise(state, tech) ? ["advise"] : [];
  const shown = ["sugar", "bricks", "credits", "techs", "give", ...advise] as const;
  const { stats } = RULES.techs[tech];
  const words: LegendWords = {
    credits: "alliance.give.credits",
    give: tech === "donations" ? "alliance.give.leftAndMore" : "alliance.give.leftToday",
    time: stats.includes("buildTime") ? "alliance.give.buildTime" : "alliance.give.travelTime",
  };
  const saved = gains.some(
    (icon) => icon !== "level" && icon.kind === "line" && icon.name === "sugar",
  );
  const entries = legendOf(lang, [...gains, ...shown.map(line)], undefined, words).map((entry) =>
    entry.id === "sugar" && saved && stats.includes("upkeep")
      ? { ...entry, text: translate(lang, "alliance.give.savedSugar") }
      : entry,
  );
  if (view?.recommended !== tech) return entries;
  const text = fillText(translate(lang, "alliance.give.advised"), {
    n: RULES.donation.points,
    m: donationPoints(state, tech),
  });
  const mark = advisedTimes(lang);
  return [...entries, { id: "advised", icon: null, mark, look: "donation-times", text }];
}

export function openingTech(state: PlayerState): AllianceTechId {
  return allianceView(state)?.recommended ?? ALLIANCE_TECH_IDS[0];
}

export interface DonationChoice {
  readonly tech: AllianceTechId;
  readonly count: number;
}

export function chooseTech(last: DonationChoice | null, tech: AllianceTechId): DonationChoice {
  return last?.tech === tech ? last : { tech, count: 1 };
}
