import { HERO_NEWS } from "@o27/data/hero-news";
import type { HeroNews } from "@o27/core/hero-news";
import { describe, expect, it } from "vitest";
import { HERO_NEWS_KEY, newsLines, newsText, readTold, tellNews } from "./heroNews";

const NOW = 1_800_000_000_000;
const KEEP = HERO_NEWS.keepMinutes * 60_000;
const news = (ago: number, change: Partial<HeroNews> = {}): HeroNews => ({
  ...{ name: "Glycomonas originis", hero: "heros-mosasaure", at: NOW - ago },
  ...change,
});
const stateOf = (...list: readonly unknown[]) => ({
  now: NOW,
  crowd: { cards: [], heroNews: list },
});

function shelfOf(text: string | null = null) {
  const saved = new Map(text === null ? [] : [[HERO_NEWS_KEY, text]]);
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
}

describe("les lignes à faire passer", () => {
  it("rien sans annonce, ni pour celles de dix minutes ou illisibles", () => {
    expect(newsLines({ now: NOW }, [])).toEqual([]);
    expect(newsLines(stateOf(news(KEEP), { name: 4 }), [])).toEqual([]);
  });

  it("trois au plus, puis une seule ligne qui compte le reste", () => {
    const list = [6, 5, 4, 3, 2].map((ago) => news(ago * 1000));
    const lines = newsLines(stateOf(...list), []);
    expect(lines.map(({ kind }) => kind)).toEqual(["one", "one", "one", "rest"]);
    expect(lines[0]).toEqual({ kind: "one", news: list[0] });
    expect(lines[3]).toEqual({ kind: "rest", all: list.slice(3) });
    expect(newsLines(stateOf(...list.slice(0, 3)), [])).toHaveLength(3);
  });

  it("une ligne passée ne revient pas, même après un rechargement ; celle qui compte les dit toutes", () => {
    const shelf = shelfOf();
    const state = stateOf(...[5, 4, 3, 2, 1].map((ago) => news(ago * 1000)));
    let told = readTold(shelf);
    for (const line of newsLines(state, told)) told = tellNews(shelf, told, line);
    expect(newsLines(state, told)).toEqual([]);
    expect(newsLines(state, readTold(shelf))).toEqual([]);
  });

  it.each(["{", "4", '{"a":1}', "[1,null]"])("une mémoire abîmée (%s) ne casse rien", (text) => {
    expect(readTold(shelfOf(text))).toEqual([]);
  });

  it("la mémoire reste bornée, et un appareil sans stockage retient pour la partie ouverte", () => {
    let told: readonly string[] = [];
    for (let at = 0; at < 300; at++) told = tellNews(null, told, { kind: "one", news: news(at) });
    expect(told).toHaveLength(2 * HERO_NEWS.read);
    expect(newsLines(stateOf(news(299)), told)).toEqual([]);
  });
});

describe("ce que dit la ligne", () => {
  it.each([
    ["fr", "heros-mosasaure", "Glycomonas originis a débloqué Mosasaure, un Légendaire"],
    ["fr", "heros-megalodon", "Glycomonas originis a débloqué Mégalodon, un Mythique"],
    ["en", "heros-mosasaure", "Glycomonas originis unlocked Mosasaur, a Legendary"],
  ] as const)("%s, %s", (lang, hero, text) => {
    expect(newsText(lang, { kind: "one", news: news(0, { hero }) })).toBe(text);
  });

  it("un nom écrit comme un trou ne remplace rien", () => {
    const line = { kind: "one", news: news(0, { name: "{hero} {rarity}" }) } as const;
    expect(newsText("fr", line)).toBe("{hero} {rarity} a débloqué Mosasaure, un Légendaire");
  });

  it("le reste se compte, au singulier aussi", () => {
    const rest = (count: number) =>
      ({ kind: "rest", all: Array.from({ length: count }, () => news(0)) }) as const;
    expect(newsText("fr", rest(1))).toBe("Et un autre, Légendaire ou Mythique");
    expect(newsText("fr", rest(12))).toBe("Et 12 autres, Légendaires ou Mythiques");
    expect(newsText("en", rest(2))).toBe("And 2 more, Legendary or Mythic");
  });
});
