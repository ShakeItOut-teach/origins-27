import { contestGain, contestTheme, contestWeek } from "@o27/core";
import type { ContestBoard, Ranking } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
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

export function contestOwn(lang: Lang, ocean: Ranking, rank: number | null): ContestOwn | null {
  const gain = rank === null ? null : contestGain(ocean, rank);
  if (rank === null || gain === null) return null;
  return {
    label: fillText(translate(lang, "contest.own"), { n: rank }),
    gains: chestGains(lang, { ...gain, energy: 0 }),
  };
}

export function contestBands(lang: Lang, ocean: Ranking): ContestBand[] {
  let first = 1;
  return BALANCE.contest.rewards.flatMap(({ toRank }) => {
    const gain = contestGain(ocean, toRank);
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

export function contestTopChests(lang: Lang, rank: number | null): ContestChests {
  const counts = BALANCE.contest.topChests;
  return {
    label: ranks(lang, 1, counts.length),
    said: fillText(translate(lang, "contest.chestsSaid"), {
      list: listText(lang, counts.map(String)),
    }),
    counts,
    mine: rank !== null && rank <= counts.length ? rank : null,
  };
}

const said = (lang: Lang, key: "contest.places" | "contest.middle" | "contest.chests"): string =>
  tutorialText(translate(lang, key), (name) => translate(lang, name));

const LAST_WEEK = contestWeek(SEASON_DAYS);

export function contestPlaces(lang: Lang): string {
  return said(lang, "contest.places");
}

export function contestWhen(
  lang: Lang,
  { week, endsAt }: Pick<ContestBoard, "week" | "endsAt">,
  now: number,
): string {
  return fillText(translate(lang, "contest.when"), {
    n: week + 1,
    total: LAST_WEEK + 1,
    t: formatCountdown(endsAt - now, lang),
  });
}

export function contestNext(lang: Lang, { week }: Pick<ContestBoard, "week">): string | null {
  if (week >= LAST_WEEK) return null;
  const name = translate(lang, `contest.theme.${contestTheme(week + 1)}`);
  const key = week + 1 === LAST_WEEK ? "contest.nextLast" : "contest.next";
  return fillText(translate(lang, key), { name, n: LAST_WEEK + 1 });
}

export function contestMiddle(lang: Lang): string {
  return said(lang, "contest.middle");
}

export function contestLegend(lang: Lang, bands: readonly ContestBand[]): LegendEntry[] {
  const facts = bands.flatMap(({ gains }) => gains.map(({ fact }) => fact));
  return legendOf(lang, [line("chest"), ...factIcons(facts)]).map((entry) =>
    entry.id === "chest" ? { ...entry, text: said(lang, "contest.chests") } : entry,
  );
}
