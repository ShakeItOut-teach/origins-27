import { contestGain, ranking } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { chestGains } from "./chestGains";
import type { ChestGain } from "./chestGains";
import { factIcons, legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import { fillText, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

export interface ContestBand {
  readonly toRank: number;
  readonly label: string;
  readonly mine: boolean;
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

export function contestBands(lang: Lang, state: PlayerState, rank: number | null): ContestBand[] {
  const ocean = ranking(state, "power");
  let first = 1;
  return BALANCE.contest.rewards.flatMap(({ toRank }) => {
    const gain = contestGain(ocean, toRank);
    const from = first;
    first = toRank + 1;
    if (gain === null) return [];
    return {
      toRank,
      label: ranks(lang, from, toRank),
      mine: rank !== null && rank >= from && rank <= toRank,
      gains: chestGains(lang, { ...gain, energy: 0, heroChests: 0 }),
    };
  });
}

export function contestTopChests(lang: Lang, rank: number | null): ContestChests {
  const counts = BALANCE.contest.topChests;
  return {
    label: ranks(lang, 1, counts.length),
    said: fillText(translate(lang, "contest.chestsSaid"), { list: counts.join(", ") }),
    counts,
    mine: rank !== null && rank <= counts.length ? rank : null,
  };
}

const said = (
  lang: Lang,
  key: "contest.text" | "contest.unpaid" | "contest.middle" | "contest.chests",
): string => tutorialText(translate(lang, key), (name) => translate(lang, name));

export function contestText(lang: Lang, pays: boolean): string {
  return said(lang, pays ? "contest.text" : "contest.unpaid");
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
