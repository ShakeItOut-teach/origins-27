import type { PlayerState } from "@o27/core";
import { freshHeroNews, readHeroNews } from "@o27/core/hero-news";
import type { HeroNews } from "@o27/core/hero-news";
import { HERO_NEWS, enHeroNews, frHeroNews } from "@o27/data/hero-news";
import { heroName, rarityName, rarityOf } from "./heroView";
import { reducedMotion } from "./motion";
import { pageCovered, screenBusy } from "./screenBusy";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import { fillText } from "./text";
import type { Lang } from "./text";
import { tokenMs } from "./tokens";

export const HERO_NEWS_KEY = "o27.annonces-heros.v1";
const LOOK_MS = 250;
const KEPT_MAX = 2 * HERO_NEWS.read;
const TEXTS = { fr: frHeroNews, en: enHeroNews } as const;

export type NewsLine =
  | { readonly kind: "one"; readonly news: HeroNews }
  | { readonly kind: "rest"; readonly all: readonly HeroNews[] };

const keyOf = ({ at, hero }: HeroNews): string => `${String(at)}/${hero}`;

export function readTold(shelf: Shelf | null): readonly string[] {
  const saved: unknown = readJson(shelf, HERO_NEWS_KEY);
  return Array.isArray(saved) ? saved.filter((one) => typeof one === "string") : [];
}

export function tellNews(
  shelf: Shelf | null,
  told: readonly string[],
  line: NewsLine,
): readonly string[] {
  const keys = line.kind === "one" ? [keyOf(line.news)] : line.all.map(keyOf);
  const kept = [...told, ...keys].slice(-KEPT_MAX);
  writeJson(shelf, HERO_NEWS_KEY, kept);
  return kept;
}

export function newsLines(
  state: Pick<PlayerState, "crowd" | "now">,
  told: readonly string[],
): readonly NewsLine[] {
  const due = freshHeroNews(readHeroNews(state.crowd?.heroNews), state.now).filter(
    (news) => !told.includes(keyOf(news)),
  );
  const ones = due.slice(0, HERO_NEWS.lines).map((news) => ({ kind: "one", news }) as const);
  const all = due.slice(HERO_NEWS.lines);
  return all.length === 0 ? ones : [...ones, { kind: "rest", all }];
}

export function newsText(lang: Lang, line: NewsLine): string {
  const texts = TEXTS[lang];
  if (line.kind === "rest") {
    const count = line.all.length;
    return fillText(texts[count === 1 ? "heroNews.oneMore" : "heroNews.more"], { n: count });
  }
  const { name, hero } = line.news;
  return fillText(texts["heroNews.line"], {
    hero: heroName(lang, hero),
    rarity: rarityName(lang, rarityOf(hero)),
    name,
  });
}

export function runNewsLine(
  isHeld: () => boolean,
  onEnd: () => void,
  onCut: () => void,
): () => void {
  const length = tokenMs(reducedMotion() ? "--dur-story" : "--dur-crossing");
  let seen = 0;
  const timer = setInterval(() => {
    const isCut = isHeld() || pageCovered(document) || screenBusy(document);
    seen += LOOK_MS;
    if (!isCut && seen < length) return;
    clearInterval(timer);
    if (isCut) onCut();
    else onEnd();
  }, LOOK_MS);
  return () => {
    clearInterval(timer);
  };
}
