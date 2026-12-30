import {
  DAY_MS,
  MICRO,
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
import { contestCounts } from "../game/contestReward";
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
const { calendar, prizes: PRIZES } = BALANCE.contest;
const TOTAL = calendar.openings.length;
const openingOf = (week: number): number => calendar.openings[week] ?? calendar.restFrom;
const at = (week: number, base = 0) => ({ week, base });

function atContestRank(rank: number): PlayerState {
  const state = { ...atRank(1), contest: at(1) };
  const others = (contestBoard(state)?.rows ?? []).filter((row) => !row.me);
  const ahead = rank === 1 ? 1e8 : (others[rank - 2]?.score ?? 2);
  const goal = ahead - 1;
  return { ...state, contest: at(1, contestProgress(state) - goal) };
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
    expect(rows).toHaveLength(PRIZES.rewards.length);
    rows.forEach((row, index) => {
      const gain = contestGain(ocean, PRIZES.rewards[index]?.toRank ?? 0, PRIZES);
      if (gain === null) throw new Error("gain attendu");
      const shown = [gain.sugar, gain.bricks, gain.proteins].map((n) => formatAmount(n, "fr"));
      const numbers = [...row.matchAll(/class="fact-text">([^<]*)</g)].map(([, text]) => text);
      expect(numbers).toEqual([...shown, String(gain.boosts)].map((text) => `+${text}`));
    });
  });

  it("la première ligne dit les coffres de héros, un nombre par rang", () => {
    const [row = ""] = rowsOf(page(atContestRank(20)));
    const counts = PRIZES.topChests.map((_, index) => contestChests(PRIZES, index + 1));
    expect(plain(row).split("|").filter(Boolean)).toEqual(["Rangs 1 à 9", ...counts.map(String)]);
    expect(row).toContain('3, 2 et 1"');
    expect(row).toContain('data-icon="chest"');
  });

  it.each([1, 9, 10, 50, 51])("au rang %i, un seul bloc dit tout le gain du rang", (rank) => {
    const state = atContestRank(rank);
    expect(Math.min(51, contestBoard(state)?.mine.rank ?? 0)).toBe(rank);
    const html = page(state);
    const own = html.split('data-testid="contest-own"')[1]?.split("</div>")[0];
    const chests = contestChests(PRIZES, rank);
    const marked = /<span class="is-mine">(\d+)</.exec(rowsOf(html)[0] ?? "")?.[1];
    expect(marked).toBe(chests === 0 ? undefined : String(chests));
    const gain = contestGain(ranking(state, "power"), rank, PRIZES);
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
    const [first, last] = [PRIZES.rewards[0], PRIZES.rewards.at(-1)];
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
    page({ ...atRank(1, openingOf(week)), contest: at(week) }, lang, open);
  const legendOf = (html: string): string =>
    html.split('data-testid="contest-legend"')[1]?.split('data-testid="contest-counts"')[0] ?? "";

  it.each(LANGS)(
    "la page nomme le concours, son numéro et ce qu'il compte (%s, ADR 0263)",
    (lang) => {
      calendar.themes.forEach((theme, week) => {
        const html = during(week, lang);
        expect(html).toContain(`${translate(lang, `contest.theme.${theme}`)}</h3>`);
        expect(html).toContain(contestCounts(lang, theme));
        expect(html).not.toMatch(/\{\w/);
        expect(html).toContain(
          lang === "fr"
            ? `Concours ${String(week + 1)} sur ${String(TOTAL)}`
            : `Contest ${String(week + 1)} of ${String(TOTAL)}`,
        );
        expect(html).not.toContain("data-legend");
      });
    },
  );

  it.each(LANGS)(
    "son « ? » dit les points, la différence avec le Classement et la suite (%s)",
    (lang) => {
      calendar.themes.forEach((theme, week) => {
        const said = legendOf(during(week, lang, true));
        const name = translate(lang, "points.about");
        expect(said).toContain(`role="region" aria-label="${name}"`);
        expect(during(week, lang)).toMatch(
          new RegExp(`aria-label="${name}"[^>]*data-testid="contest-legend"`),
        );
        expect(said).toContain('<span class="legend-icon"><span class="legend-count">+');
        expect(said).not.toContain('aria-hidden="true"><span class="legend-count"');
        expect(said.includes(translate(lang, "points.lost"))).toBe(theme === "power");
        expect(said).toContain(translate(lang, "contest.text"));
        expect(said).toContain("legend-count");
        expect(said).not.toMatch(/\{\w/);
        expect(said).toContain(String(BALANCE.contest.top));
        const next = calendar.themes[week + 1];
        const then =
          next === undefined
            ? translate(lang, "contest.last")
            : fillText(translate(lang, "contest.next"), {
                name: translate(lang, `contest.theme.${next}`),
              });
        expect(said).toContain(then);
      });
      expect(held.gestures).toContain("legendContestPoints");
    },
  );

  it.each([
    [
      "fr",
      "La force que vous détruisez dans vos 5 plus grosses tueries",
      [
        "Seul un combat gagné compte.",
        "Plus les deux camps sont forts",
        "Les humains comptent aussi, chacun une seule fois",
      ],
      [
        "Sans victoire contre un Spécimen",
        "Amis de la saison, chasses et Léviathan ne comptent pas",
      ],
    ],
    [
      "en",
      "The strength you destroy in your 5 best victories",
      ["The stronger both sides are", "Humans count too, each only once"],
      [
        "Without a victory against a Specimen",
        "This season’s friends, hunts and the Leviathan do not count",
      ],
    ],
  ] as const)(
    "le meilleur tueur dit combien de tueries comptent, et lesquelles non (%s, ADR 0271)",
    (lang, wins, counted, left) => {
      const week = calendar.themes.indexOf("slain");
      expect(during(week, lang)).toContain(wins);
      const rules = legendOf(during(week, lang, true));
      for (const rule of [...counted, ...left]) expect(rules).toContain(rule);
      calendar.themes.forEach((theme, index) => {
        const said = legendOf(during(index, lang, true));
        expect(said.includes(translate(lang, "points.slainFoes"))).toBe(theme === "slain");
      });
      const won = {
        ...atRank(1, openingOf(week)),
        contest: { ...at(week), wins: { specimens: [900_000, 40], humans: {} } },
      };
      const html = page(won, lang);
      expect(html).toContain(`+${formatAmount(900_040 * MICRO, lang)}<`);
      expect(html).toContain('data-testid="contest-own"');
    },
  );

  it("le « ? » des récompenses nomme aussi le concours", () => {
    expect(during(1, "fr", true)).toContain(
      '<strong>Meilleur gain de puissance</strong><p class="contest-middle"',
    );
  });

  it.each(LANGS)("le dernier concours paie comme les autres (%s, ADR 0271)", (lang) => {
    const html = during(TOTAL - 1, lang);
    expect(html).toContain('data-testid="contest-rewards"');
    expect(html).toContain('data-testid="contest-own"');
  });

  it.each(LANGS)(
    "les jours de repos, la page dit d'ouvrir ses coffres, sans liste ni gain (%s)",
    (lang) => {
      const html = page({ ...atRank(1, calendar.restFrom), contest: null }, lang);
      expect(html).toContain(translate(lang, "contest.rest"));
      for (const part of ["contest-rewards", "contest-list", "contest-left", "legend-open"])
        expect(html).not.toContain(`data-testid="${part}"`);
    },
  );

  it.each(LANGS)(
    "le concours en cours garde ses récompenses, le suivant prend les nouvelles (%s)",
    (lang) => {
      const ongoing = (day: number, week: number): PlayerState => {
        const seasonStart = Date.UTC(2026, 11, 22, 15, 54);
        const state = atRank(1, day);
        return { ...state, seasonStart, now: seasonStart + (day - 1) * DAY_MS, contest: at(week) };
      };
      const kept = page(ongoing(9, 1), lang, true);
      expect(kept).toContain(`${translate(lang, "contest.theme.troops")}</h3>`);
      expect(kept).toContain(translate(lang, "contest.theme.loot"));
      expect(kept).toMatch(/De 2 à 8|2 to 8/);
      expect(rowsOf(kept)[1]).toContain('class="fact-text">+300<');
      expect(rowsOf(kept)[1]).toContain('class="fact-text">+10<');
      const [best] = PRIZES.rewards;
      const after = rowsOf(page(ongoing(12, 2), lang))[1];
      expect(after).toContain(`class="fact-text">+${String(best?.proteins)}<`);
      expect(after).toContain(`class="fact-text">+${String(best?.boosts)}<`);
    },
  );

  it.each(LANGS)("le nom du concours domine, son numéro n'alerte de rien (%s)", (lang) => {
    const state = { ...atRank(1, 8), contest: at(1) };
    const html = page(state, lang);
    const left = formatCountdown((contestBoard(state)?.endsAt ?? 0) - state.now, lang);
    const when = fillText(translate(lang, "contest.when"), { n: 2, total: TOTAL, t: left });
    expect(html).toContain(`class="sheet-level" data-testid="contest-left">${when}</p>`);
    expect(html.split('data-testid="contest-theme">')[1]?.split("</h3>")[0]).toContain(
      'width="20"',
    );
    const sheet = readSheet("../ui/ContestSheet.css");
    expect(declared(sheet, ".contest-name", "font-size")).toBe("var(--font-size-6)");
    expect(declared(sheet, ".contest-name", "line-height")).toBe("1.1");
  });

  const atStart = (): PlayerState => ({ ...atRank(1, openingOf(0)), contest: at(0, 1e12) });

  it.each([
    ["fr", "Votre progression\u00A0: +", " · rang 1"],
    ["en", "Your progress: +", " · rank 1"],
  ] as const)(
    "la progression est une seule phrase, ponctuée par sa langue (%s)",
    (lang, yours, rank) => {
      const state = atContestRank(1);
      const line = page(state, lang).split('data-testid="contest-mine">')[1]?.split("</p>")[0];
      const score = formatAmount((contestBoard(state)?.mine.score ?? 0) * MICRO, lang);
      expect(line?.replace(/<[^>]*>/g, "")).toBe(`${yours}${score}${rank}`);
    },
  );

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
    const card = { ...humanCard(9), week: 0, contest: 40 };
    const html = page(withCrowd(atStart(), { cards: [card] }));
    expect(html).toContain("rang 2");
    expect(html).not.toContain('data-testid="contest-own"');
  });
});
