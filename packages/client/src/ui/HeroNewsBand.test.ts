import { createPlayer, newHeroes, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HeroNews as News } from "@o27/core/hero-news";
import { elementTier } from "@o27/data";
import type * as React from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GESTURES_KEY, countGesturesOn } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { propsOf, walk } from "./heldHooks.fixture";
import { HeroNews } from "./HeroNews";
import { HeroNewsBand } from "./HeroNewsBand";
import { Voice } from "./Voice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const words = (node: unknown): string => {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(words).join("");
  const inside = (node as { props?: { children?: unknown } } | null)?.props?.children;
  return inside === undefined ? "" : words(inside);
};

type Props = ComponentProps<typeof HeroNewsBand>;

const NOW = 1_800_000_000_000;
const REST = 1100;
const CROSSING = 7000;
const STORY = 6000;
const TOKENS: Readonly<Record<string, string>> = {
  "--dur-read": "1.1s",
  "--dur-crossing": "7s",
  "--dur-story": "6s",
};
const FIRST = "Alpha a débloqué Mosasaure, un Légendaire";
const SECOND = "Beta a débloqué Mégalodon, un Mythique";
const ALPHA: News = { name: "Alpha", hero: "heros-mosasaure", at: NOW - 9000 };
const BETA: News = { name: "Beta", hero: "heros-megalodon", at: NOW - 8000 };

const born = { ...createPlayer(7, NOW, NOW), tier: 9, heroes: newHeroes() };
const stateWith = (...heroNews: readonly unknown[]): PlayerState =>
  withCrowd(born, { cards: [], heroNews });
const FREE = { running: null, know: null };
const guideOf = (on: boolean) => ({
  ...{ on, seen: new Set<string>(), tabs: [], reports: false, builds: null },
});

function play(change: Partial<Props> = {}, reduced = false) {
  const saved = new Map<string, string>();
  const shelf = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
  const present = new Set<string>();
  const page = Object.assign(new EventTarget(), { localStorage: shelf });
  const sight = { hidden: false };
  vi.stubGlobal("window", page);
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  vi.stubGlobal("document", {
    get hidden() {
      return sight.hidden;
    },
    documentElement: null,
    activeElement: null,
    querySelector: (selector: string) =>
      selector.split(",").some((one) => present.has(one.trim())) ? {} : null,
  });
  countGesturesOn(shelf);
  const guide = guideOf(false);
  let props: Props = {
    store: { subscribe: () => () => undefined, awaitsNews: () => false },
    state: stateWith(ALPHA, BETA),
    lang: "fr",
    news: { pending: false, shown: false },
    arrival: { busy: false },
    tutorial: { session: FREE },
    announcing: false,
    desk: { subscribe: () => () => undefined, get: () => guide },
    ...change,
  };
  const live = mountLive(HeroNewsBand, props);
  live.tree();
  const set = (next: Partial<Props>): void => {
    props = { ...props, ...next };
    live.set(props);
    live.tree();
  };
  const wait = async (ms: number): Promise<void> => {
    for (let left = ms; left > 0; left -= 50) {
      live.tree();
      await vi.advanceTimersByTimeAsync(Math.min(50, left));
    }
    live.tree();
  };
  const band = () =>
    walk(live.tree()).find(
      (one) => (one.props as Record<string, unknown>)["data-testid"] === "hero-news",
    );
  const shown = (): string | null => {
    const line = band();
    return line === undefined ? null : words(line);
  };
  const said = () => propsOf(live.tree(), Voice)?.children;
  return { present, saved, sight, set, wait, band, shown, said, tree: live.tree };
}

describe("le bandeau des héros rares (ADR 0291)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("getComputedStyle", () => ({
      getPropertyValue: (name: string) => TOKENS[name] ?? "",
    }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("attend le moment calme, passe une ligne après l'autre, puis s'en va", async () => {
    const { wait, shown, band } = play();
    expect(shown()).toBeNull();
    await wait(REST);
    expect(shown()).toBe(FIRST);
    await wait(CROSSING - 100);
    expect(shown()).toBe(FIRST);
    await wait(150);
    expect(shown()).toBe(SECOND);
    await wait(CROSSING + 50);
    expect(band()).toBeUndefined();
    await wait(60_000);
    expect(band()).toBeUndefined();
  });

  it("après trois lignes, une seule compte le reste", async () => {
    const many = Array.from({ length: 7 }, (_, n) => ({
      ...BETA,
      name: `N${String(n)}`,
      at: NOW + n,
    }));
    const { wait, shown } = play({ state: stateWith(...many) });
    await wait(REST + 3 * (CROSSING + 50));
    expect(shown()).toBe("Et 4 autres, Légendaires ou Mythiques");
    await wait(CROSSING + 50);
    expect(shown()).toBeNull();
  });

  it("une ligne passée ne revient pas avec la foule suivante, ni après un rechargement", async () => {
    const { wait, shown, set, saved } = play({ state: stateWith(ALPHA) });
    await wait(REST + CROSSING + 50);
    set({ state: stateWith(ALPHA) });
    await wait(60_000);
    expect(shown()).toBeNull();
    expect(saved.get("o27.annonces-heros.v1")).toBe(`["${String(ALPHA.at)}/heros-mosasaure"]`);
    set({ state: stateWith(ALPHA, BETA) });
    await wait(REST);
    expect(shown()).toBe(SECOND);
  });

  it("compte chaque ligne vue, une fois (C-17)", async () => {
    const { wait, saved } = play();
    await wait(REST + 2 * (CROSSING + 50));
    expect(JSON.parse(saved.get(GESTURES_KEY) ?? "{}")).toEqual({ heroNewsSeen: 2 });
  });

  it.each<[string, Partial<Props>]>([
    [
      "le guide du départ",
      { desk: { subscribe: () => () => undefined, get: () => guideOf(true) } },
    ],
    ["un tuto", { tutorial: { session: { running: { id: "Cell" }, know: null } } } as never],
    ["« À savoir »", { tutorial: { session: { running: null, know: { id: "Cell" } } } } as never],
    ["l'arrivée", { arrival: { busy: true } }],
    ["le bilan du retour", { news: { pending: true, shown: false } }],
    ["le bilan montré", { news: { pending: false, shown: true } }],
    ["une annonce", { announcing: true }],
    [
      "des nouvelles attendues",
      { store: { subscribe: () => () => undefined, awaitsNews: () => true } },
    ],
  ])("rien pendant %s", async (_, change) => {
    const { wait, band, said } = play(change);
    await wait(60_000);
    expect(band()).toBeUndefined();
    expect(said()).toBe("");
  });

  it.each([".veil", '[role="dialog"]', ".loss", "[data-tuto-know]", ".strike"])(
    "%s ouvert : elle attend ; ouvert pendant la traversée, elle s'efface et repasse ensuite",
    async (over) => {
      const { present, wait, shown, said } = play();
      present.add(over);
      await wait(60_000);
      expect(shown()).toBeNull();
      present.delete(over);
      await wait(2 * REST);
      expect(shown()).toBe(FIRST);
      present.add(over);
      await wait(300);
      expect(shown()).toBeNull();
      expect(said()).toBe(FIRST);
      present.delete(over);
      await wait(2 * REST);
      expect(shown()).toBe(FIRST);
    },
  );

  it("page cachée, rien ne passe", async () => {
    const { sight, wait, shown } = play();
    sight.hidden = true;
    await wait(60_000);
    expect(shown()).toBeNull();
  });

  it("une foule plus neuve, sans annonce, ne coupe pas la ligne qui passe", async () => {
    const { wait, shown, set } = play({ state: stateWith(ALPHA) });
    await wait(REST);
    set({ state: born });
    await wait(CROSSING - 200);
    expect(shown()).toBe(FIRST);
  });

  it("le lecteur d'écran l'entend par une seule voix, l'image est muette", async () => {
    const { wait, said, band, tree } = play();
    expect(said()).toBe("");
    await wait(REST);
    expect(said()).toBe(FIRST);
    expect(band()?.props).toMatchObject({ "aria-hidden": "true" });
    expect(walk(tree()).filter(({ type }) => type === Voice)).toHaveLength(1);
    await wait(CROSSING + 50);
    expect(said()).toBe(SECOND);
  });

  it.each([
    ["un Légendaire", ALPHA, "rarity-legendary", "is-left"],
    ["un Mythique", BETA, "rarity-mythic", "is-right"],
  ])("%s pas encore à lui se montre net, cerclé de sa rareté, sans cadenas", async (...row) => {
    const [, news, circle, side] = row;
    const { wait, band } = play({ state: stateWith(news) });
    await wait(REST);
    const html = renderToStaticMarkup(band() as React.ReactElement);
    expect(html).toContain(`hero-medal ${circle}"`);
    expect(html).toContain(`<img class="${side}" src="/heros/${news.hero}.webp"`);
    expect(html).not.toMatch(/is-unknown|hero-lock/);
  });

  it("le nom du joueur ressort : plus gras, et droit", async () => {
    const { wait, band } = play();
    await wait(REST);
    const html = renderToStaticMarkup(band() as React.ReactElement);
    expect(html).toContain("<strong>Alpha</strong> a débloqué Mosasaure, un Légendaire");
    const sheet = readSheet("../ui/HeroNewsBand.css");
    expect(ruleOf(sheet, ".hero-news-line strong")).toMatch(/font-weight: 700;/);
    expect(sheet).not.toContain("italic");
  });

  it("elle s'arrête au milieu, le temps d'être lue, sans rien couper", () => {
    const sheet = readSheet("../ui/HeroNewsBand.css");
    expect(sheet).toMatch(/from \{\s*transform: translateX\(100%\);/);
    expect(sheet).toMatch(/12%,\s*88% \{\s*transform: none;/);
    expect(sheet).toMatch(/to \{\s*transform: translateX\(-100%\);/);
    expect(sheet).not.toMatch(/nowrap|ellipsis|[\s;]height: (?!36px)/);
  });

  it("« réduire les animations » : elle paraît le temps d'être lue, sans traverser", async () => {
    const { wait, shown } = play({ state: stateWith(ALPHA) }, true);
    await wait(REST + STORY - 100);
    expect(shown()).toBe(FIRST);
    await wait(200);
    expect(shown()).toBeNull();
    const css = readSheet("../ui/HeroNewsBand.css");
    const still = css.slice(css.indexOf("prefers-reduced-motion"));
    expect(still).toMatch(/\.hero-news-line \{[^}]*animation: none;/);
  });

  it("la bande est sous les ressources, ne prend pas le toucher et laisse la colonne des outils", () => {
    const sheet = readSheet("../ui/HeroNewsBand.css");
    const rule = ruleOf(sheet, ".hero-news");
    expect(rule).toMatch(/position: fixed;/);
    expect(rule).toMatch(/top: var\(--counters-room\);/);
    expect(rule).toMatch(/pointer-events: none;/);
    for (const page of [".is-over-map", ".edge-tabs"])
      expect(ruleOf(sheet, `.page:has(${page}) .hero-news`)).toMatch(/right: calc\(var\(--touch\)/);
    const wide = sheet.slice(sheet.indexOf("@media (min-width: 1100px)"));
    expect(wide).toMatch(/:has\(\.edge-tabs\) \.hero-news \{\s*right: [^;]*\+ var\(--touch\)/);
    expect(ruleOf(sheet, ".page:has(.page-tabs) .hero-news")).toMatch(/top: [^;]*var\(--touch\)/);
  });
});

describe("le bandeau ne se charge que s'il a à dire", () => {
  const props = (state: PlayerState): Props => ({ state }) as Props;
  const open = elementTier("heroes");
  const at = (tier: number, state: PlayerState) => HeroNews(props({ ...state, tier }));

  it("rien sans annonce, ni avant les héros (règle n° 1)", () => {
    expect(at(open, born)).toBeNull();
    expect(at(open - 1, stateWith(ALPHA))).toBeNull();
    expect(at(open, stateWith(ALPHA))).not.toBeNull();
  });
});
