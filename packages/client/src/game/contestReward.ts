import { contestCalendar, contestGain } from "@o27/core";
import type { ContestBoard, PlayerState, Ranking } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ContestPrizes, ContestTheme } from "@o27/data";
import { listText } from "./battleWords";
import { chestGains } from "./chestGains";
import type { ChestGain } from "./chestGains";
import { factIcons, legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import { fillText, formatCountdown, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

export interface ContestBand {
  readonly toRank: number;
  readonly label: string;
  readonly gains: readonly ChestGain[];
}

export interface ContestOwn {
  readonly label: string;
  readonly gains: readonly ChestGain[];
}

export interface ContestChests {
  readonly label: string;
  readonly said: string;
  readonly counts: readonly number[];
  readonly mine: number | null;
}

function ranks(lang: Lang, first: number, last: number): string {
  return first === last
    ? fillText(translate(lang, "contest.band"), { a: first })
    : fillText(translate(lang, "contest.bandTo"), { a: first, b: last });
}

export function contestOwn(
  lang: Lang,
  ocean: Ranking,
  prizes: ContestPrizes,
  rank: number | null,
): ContestOwn | null {
  const gain = rank === null ? null : contestGain(ocean, rank, prizes);
  if (rank === null || gain === null) return null;
  return {
    label: fillText(translate(lang, "contest.own"), { n: rank }),
    gains: chestGains(lang, { ...gain, energy: 0 }),
  };
}

export function contestBands(lang: Lang, ocean: Ranking, prizes: ContestPrizes): ContestBand[] {
  let first = 1;
  return prizes.rewards.flatMap(({ toRank }) => {
    const gain = contestGain(ocean, toRank, prizes);
    const from = first;
    first = toRank + 1;
    if (gain === null) return [];
    return {
      toRank,
      label: ranks(lang, from, toRank),
      gains: chestGains(lang, { ...gain, energy: 0, heroChests: 0 }),
    };
  });
}

export function contestTopChests(
  lang: Lang,
  { topChests: counts }: ContestPrizes,
  rank: number | null,
): ContestChests {
  return {
    label: ranks(lang, 1, counts.length),
    said: fillText(translate(lang, "contest.chestsSaid"), {
      list: listText(lang, counts.map(String)),
    }),
    counts,
    mine: rank !== null && rank <= counts.length ? rank : null,
  };
}

const said = (lang: Lang, key: "contest.places" | "contest.chests"): string =>
  tutorialText(translate(lang, key), (name) => translate(lang, name));

export function contestPlaces(lang: Lang): string {
  return said(lang, "contest.places");
}

export function contestCounts(lang: Lang, theme: ContestTheme): string {
  return fillText(translate(lang, `contest.counts.${theme}`), {
    n: BALANCE.contest.slain.bestWins,
  });
}

const themesOf = (seasonStart: number) => contestCalendar(seasonStart).themes;

export function contestWhen(
  lang: Lang,
  { week, endsAt }: Pick<ContestBoard, "week" | "endsAt">,
  { now, seasonStart }: Pick<PlayerState, "now" | "seasonStart">,
): string {
  return fillText(translate(lang, "contest.when"), {
    n: week + 1,
    total: themesOf(seasonStart).length,
    t: formatCountdown(endsAt - now, lang),
  });
}

export function contestNext(
  lang: Lang,
  { week }: Pick<ContestBoard, "week">,
  seasonStart: number,
): string {
  const theme = themesOf(seasonStart)[week + 1];
  if (theme === undefined) return translate(lang, "contest.last");
  return fillText(translate(lang, "contest.next"), {
    name: translate(lang, `contest.theme.${theme}`),
  });
}

export function contestMiddle(lang: Lang, { rewards }: ContestPrizes): string {
  const hours = rewards.map(({ productionHours }) => productionHours);
  return fillText(translate(lang, "contest.middle"), {
    contestLow: Math.min(...hours),
    contestHigh: Math.max(...hours),
  });
}

export function contestLegend(lang: Lang, bands: readonly ContestBand[]): LegendEntry[] {
  const facts = bands.flatMap(({ gains }) => gains.map(({ fact }) => fact));
  return legendOf(lang, [line("chest"), ...factIcons(facts)]).map((entry) =>
    entry.id === "chest" ? { ...entry, text: said(lang, "contest.chests") } : entry,
  );
}
