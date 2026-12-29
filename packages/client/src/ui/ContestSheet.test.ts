import { contestBoard, contestChests, contestGain, contestProgress, ranking } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { atRank } from "../game/leagueRank.fixture";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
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
    expect(row).toContain(`: ${counts.join(", ")}"`);
    expect(row).toContain('data-icon="chest"');
  });

  it.each([
    [1, ["Rangs 1 à 9", "Rang 1"], "10"],
    [9, ["Rangs 1 à 9", "Rangs 4 à 10"], "1"],
    [10, ["Rangs 4 à 10"], undefined],
    [50, ["Rangs 26 à 50"], undefined],
    [51, [], undefined],
  ])("au rang %i, ses lignes et son nombre de coffres sont marqués", (rank, bands, chests) => {
    const state = atContestRank(rank);
    expect(Math.min(51, contestBoard(state)?.mine.rank ?? 0)).toBe(rank);
    const rows = rowsOf(page(state));
    const marked = rows.filter((row) => /^[^>]*is-mine/.test(row));
    expect(marked.map((row) => /<strong>([^<]*)</.exec(row)?.[1])).toEqual(bands);
    expect(/<span class="is-mine">(\d+)</.exec(rows[0] ?? "")?.[1]).toBe(chests);
  });

  it("les lignes de la liste gardent un nom et un score, sans coffre", () => {
    const list = page(atContestRank(1)).split('data-testid="contest-list"')[1] ?? "";
    expect(list).toContain("rank-score");
    expect(list).not.toContain("data-icon");
  });

  it.each(LANGS)("le « ? » nomme chaque icône et dit d'où viennent les ressources (%s)", (lang) => {
    const html = page(atContestRank(1), lang, true);
    const [first, last] = [BALANCE.contest.rewards[0], BALANCE.contest.rewards.at(-1)];
    const named = [...html.matchAll(/data-legend="(\w+)"/g)].map(([, icon]) => icon);
    const shown = rowsOf(html).flatMap((row) =>
      [...row.matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon),
    );
    expect(named).toEqual([...new Set(shown)]);
    const middle = /class="contest-middle">([^<]*)</.exec(html)?.[1] ?? "";
    expect(middle).toContain(String(first?.productionHours));
    expect(middle).toContain(String(last?.productionHours));
    expect(html).not.toMatch(/\{\w/);
    expect(held.gestures).toContain("legendContest");
  });

  it("légende fermée, rien n'est calculé pour elle (F-16)", () => {
    expect(page(atContestRank(1))).not.toContain("data-legend");
  });

  it.each(LANGS)("le texte dit combien de places gagnent (%s)", (lang) => {
    const role = /class="sheet-role">([^<]*)</.exec(page(atContestRank(1), lang))?.[1] ?? "";
    expect(role).toContain(String(BALANCE.contest.top));
    expect(role).not.toMatch(/\{|cinquante|fifty/);
  });

  it.each(LANGS)("au dernier concours, ni gain ni « ? » : la page dit pourquoi (%s)", (lang) => {
    const last = (day: number) =>
      page({ ...atRank(1, day), contest: { week: Math.floor((day - 1) / 7), base: 0 } }, lang);
    expect(last(21)).toContain('data-testid="contest-rewards"');
    expect(last(21)).toContain('data-testid="legend-open"');
    for (const day of [22, 27]) {
      const html = last(day);
      expect(html).toContain(translate(lang, "contest.unpaid"));
      expect(html).not.toContain('data-testid="contest-rewards"');
      expect(html).not.toContain('data-testid="legend-open"');
      expect(html).toContain('data-testid="contest-list"');
    }
  });

  it("sans concours en cours, les gains restent lisibles, et aucune ligne n'est à soi", () => {
    const html = page({ ...atRank(1), contest: null });
    expect(rowsOf(html)).toHaveLength(BALANCE.contest.rewards.length + 1);
    expect(html).not.toContain("is-mine");
    expect(html).not.toContain('data-testid="contest-list"');
  });
});
