import {
  contestBoard,
  contestChests,
  contestGain,
  contestProgress,
  ranking,
  withCrowd,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type * as rewardTexts from "../game/contestReward";
import { humanCard } from "../game/human.fixture";
import { atRank } from "../game/leagueRank.fixture";
import { fillText, formatAmount, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { ContestSheet } from "./ContestSheet";

const held = { open: false, gestures: [] as string[] };

vi.mock("../game/useLegend", () => ({
  useLegend: (gesture: string) => {
    held.gestures.push(gesture);
    return {
      open: held.open,
      toggle: () => undefined,
      id: "legende",
      button: { current: null },
      panel: { current: null },
    };
  },
}));

const prepared = vi.hoisted(() => vi.fn());
vi.mock("../game/contestReward", async (original) => {
  const real = await original<typeof rewardTexts>();
  return {
    ...real,
    contestNext: (...about: Parameters<typeof real.contestNext>) => {
      prepared("next");
      return real.contestNext(...about);
    },
    contestPlaces: (lang: Lang) => {
      prepared("places");
      return real.contestPlaces(lang);
    },
  };
});

const LANGS: readonly Lang[] = ["fr", "en"];

function atContestRank(rank: number): PlayerState {
  const state = { ...atRank(1), contest: { week: 0, base: 0 } };
  const others = (contestBoard(state)?.rows ?? []).filter((row) => !row.me);
  const ahead = rank === 1 ? 1e8 : (others[rank - 2]?.score ?? 2);
  const goal = ahead - 1;
  return { ...state, contest: { week: 0, base: contestProgress(state) - goal } };
}

function page(state: PlayerState, lang: Lang = "fr", open = false): string {
  held.open = open;
  return renderToStaticMarkup(
    createElement(ContestSheet, { state, lang, onClose: () => undefined }),
  );
}

const rowsOf = (html: string): string[] =>
  (html.split('data-testid="contest-rewards"')[1]?.split("</ul>")[0] ?? "").split("<li").slice(1);
const plain = (html: string): string => html.replace(/^[^>]*>/, "").replace(/<[^>]*>/g, "|");

describe("les gains du concours à l'écran (ADR 0259)", () => {
  it("les montants de chaque rang sont ceux que le moteur versera", () => {
    const state = atContestRank(1);
    const ocean = ranking(state, "power");
    const rows = rowsOf(page(state)).slice(1);
    expect(rows).toHaveLength(BALANCE.contest.rewards.length);
    rows.forEach((row, index) => {
      const gain = contestGain(ocean, BALANCE.contest.rewards[index]?.toRank ?? 0);
      if (gain === null) throw new Error("gain attendu");
      const shown = [gain.sugar, gain.bricks, gain.proteins].map((n) => formatAmount(n, "fr"));
      const numbers = [...row.matchAll(/class="fact-text">([^<]*)</g)].map(([, text]) => text);
      expect(numbers).toEqual([...shown, String(gain.boosts)].map((text) => `+${text}`));
    });
  });

  it("la première ligne dit les coffres de héros, un nombre par rang", () => {
    const [row = ""] = rowsOf(page(atContestRank(20)));
    const counts = BALANCE.contest.topChests.map((_, index) => contestChests(index + 1));
    expect(plain(row).split("|").filter(Boolean)).toEqual(["Rangs 1 à 9", ...counts.map(String)]);
    expect(row).toContain('3, 2 et 1"');
    expect(row).toContain('data-icon="chest"');
  });

  it.each([1, 9, 10, 50, 51])("au rang %i, un seul bloc dit tout le gain du rang", (rank) => {
    const state = atContestRank(rank);
    expect(Math.min(51, contestBoard(state)?.mine.rank ?? 0)).toBe(rank);
    const html = page(state);
    const own = html.split('data-testid="contest-own"')[1]?.split("</div>")[0];
    const chests = contestChests(rank);
    const marked = /<span class="is-mine">(\d+)</.exec(rowsOf(html)[0] ?? "")?.[1];
    expect(marked).toBe(chests === 0 ? undefined : String(chests));
    const gain = contestGain(ranking(state, "power"), rank);
    if (gain === null) {
      expect(own).toBeUndefined();
      return;
    }
    const amounts = [gain.sugar, gain.bricks, gain.proteins].map((n) => formatAmount(n, "fr"));
    const counts = [gain.boosts, ...(chests === 0 ? [] : [chests])].map(String);
    const numbers = [...(own ?? "").matchAll(/class="fact-text">([^<]*)</g)].map(([, n]) => n);
    expect(own).toContain(`<strong>Votre gain au rang\u00A0${String(rank)}</strong>`);
    expect(numbers).toEqual([...amounts, ...counts].map((text) => `+${text}`));
  });

  it("les lignes de la liste gardent un nom et un score, sans coffre", () => {
    const list = page(atContestRank(1)).split('data-testid="contest-list"')[1] ?? "";
    expect(list).toContain("rank-score");
    expect(list).not.toContain("data-icon");
  });

  it.each(LANGS)("le « ? » nomme chaque icône et dit d'où viennent les ressources (%s)", (lang) => {
    const html = page(atContestRank(1), lang, true);
    const rewards = html.slice(html.lastIndexOf('class="legend"'));
    const [first, last] = [BALANCE.contest.rewards[0], BALANCE.contest.rewards.at(-1)];
    const named = [...rewards.matchAll(/data-legend="(\w+)"/g)].map(([, icon]) => icon);
    const shown = rowsOf(html).flatMap((row) =>
      [...row.matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon),
    );
    expect(named).toEqual([...new Set(shown)]);
    const middle = /class="contest-middle">([^<]*)</.exec(rewards)?.[1] ?? "";
    expect(html).toMatch(/un nombre par rang|one number per rank/);
    expect(middle).toContain(String(first?.productionHours));
    expect(middle).toContain(String(last?.productionHours));
    expect(html).not.toMatch(/\{\w/);
    expect(held.gestures).toContain("legendContest");
  });

  it("légende fermée, rien n'est calculé pour elle (F-16)", () => {
    prepared.mockClear();
    expect(page(atContestRank(1))).not.toContain("data-legend");
    expect(prepared).not.toHaveBeenCalled();
    page(atContestRank(1), "fr", true);
    expect(prepared.mock.calls.flat()).toEqual(["next", "places"]);
  });

  const during = (week: number, lang: Lang, open = false): string =>
    page({ ...atRank(1, week * 7 + 1), contest: { week, base: 0 } }, lang, open);
  const legendOf = (html: string): string =>
    html.split('data-testid="contest-legend"')[1]?.split('data-testid="contest-counts"')[0] ?? "";

  it.each(LANGS)(
    "la page nomme le concours, son numéro et ce qu'il compte (%s, ADR 0263)",
    (lang) => {
      BALANCE.contest.themes.forEach((theme, week) => {
        const html = during(week, lang);
        expect(html).toContain(`${translate(lang, `contest.theme.${theme}`)}</h3>`);
        expect(html).toContain(translate(lang, `contest.counts.${theme}`));
        expect(html).toContain(
          lang === "fr" ? `Concours ${String(week + 1)} sur 4` : `Contest ${String(week + 1)} of 4`,
        );
        expect(html).not.toContain("data-legend");
      });
    },
  );

  it.each(LANGS)(
    "son « ? » dit les points, la différence avec le Classement et la suite (%s)",
    (lang) => {
      BALANCE.contest.themes.forEach((theme, week) => {
        const said = legendOf(during(week, lang, true));
        const name = translate(lang, "points.about");
        expect(said).toContain(`role="region" aria-label="${name}"`);
        expect(during(week, lang)).toMatch(
          new RegExp(`aria-label="${name}"[^>]*data-testid="contest-legend"`),
        );
        expect(said).toContain('<span class="legend-icon"><span class="legend-count">+');
        expect(said).not.toContain('aria-hidden="true"><span class="legend-count"');
        expect(said.includes(translate(lang, "points.lost"))).toBe(theme !== "loot");
        expect(said).toContain(translate(lang, "contest.text"));
        expect(said).toContain("legend-count");
        expect(said).not.toMatch(/\{\w/);
        const next = BALANCE.contest.themes[week + 1];
        const paid = next !== undefined;
        expect(said.includes(String(BALANCE.contest.top))).toBe(paid);
        expect(/ni coffre|no chest/.test(said)).toBe(paid);
        if (next !== undefined) expect(said).toContain(translate(lang, `contest.theme.${next}`));
      });
      expect(held.gestures).toContain("legendContestPoints");
    },
  );

  it("le « ? » des récompenses nomme aussi le concours", () => {
    expect(during(1, "fr", true)).toContain(
      '<strong>Cellules filles</strong><p class="contest-middle"',
    );
  });

  it.each(LANGS)("au dernier concours, ni gain ni coffre : la page dit pourquoi (%s)", (lang) => {
    const last = (day: number) =>
      page({ ...atRank(1, day), contest: { week: Math.floor((day - 1) / 7), base: 0 } }, lang);
    expect(last(21)).toContain('data-testid="contest-rewards"');
    expect(last(21)).toContain('data-testid="legend-open"');
    for (const day of [22, 27]) {
      const html = last(day);
      expect(html).toContain(translate(lang, "contest.unpaid"));
      expect(html).not.toContain('data-testid="contest-rewards"');
      expect(html).not.toContain('data-testid="legend-open"');
      expect(html).not.toContain('data-testid="contest-own"');
      expect(html).toContain('data-testid="contest-list"');
    }
  });

  it.each(LANGS)("le nom du concours domine, son numéro n'alerte de rien (%s)", (lang) => {
    const state = { ...atRank(1, 8), contest: { week: 1, base: 0 } };
    const html = page(state, lang);
    const left = formatCountdown((contestBoard(state)?.endsAt ?? 0) - state.now, lang);
    const when = fillText(translate(lang, "contest.when"), { n: 2, total: 4, t: left });
    expect(html).toContain(`class="sheet-level" data-testid="contest-left">${when}</p>`);
    expect(html.split('data-testid="contest-theme">')[1]?.split("</h3>")[0]).toContain(
      'width="20"',
    );
    const sheet = readSheet("../ui/ContestSheet.css");
    expect(declared(sheet, ".contest-name", "font-size")).toBe("var(--font-size-6)");
    expect(declared(sheet, ".contest-name", "line-height")).toBe("1.1");
  });

  const atStart = (): PlayerState => ({ ...atRank(1, 8), contest: { week: 1, base: 1e12 } });

  it.each(LANGS)("sans aucun point, ni rang ni gain à soi au concours (%s)", (lang) => {
    expect(contestBoard(atStart())?.rows[0]?.score).toBe(0);
    const html = page(atStart(), lang);
    expect(html).toContain(translate(lang, "ranking.nobody"));
    expect(html.split("<span>–</span>")).toHaveLength(BALANCE.contest.top + 1);
    expect(html).not.toContain('data-testid="contest-own"');
    expect(html).not.toContain("is-mine");
    expect(html).toContain('data-testid="contest-rewards"');
  });

  it("au premier point d'un autre, le rang revient, mais aucun gain n'est annoncé à zéro", () => {
    const card = { ...humanCard(9), week: 1, contest: 40 };
    const html = page(withCrowd(atStart(), { cards: [card] }));
    expect(html).toContain("rang 2");
    expect(html).not.toContain('data-testid="contest-own"');
  });

  it("sans concours en cours, les gains restent lisibles, et aucune ligne n'est à soi", () => {
    const html = page({ ...atRank(1), contest: null });
    expect(rowsOf(html)).toHaveLength(BALANCE.contest.rewards.length + 1);
    expect(html).not.toContain("is-mine");
    expect(html).not.toContain('data-testid="contest-own"');
    expect(html).not.toContain('data-testid="contest-list"');
  });
});
