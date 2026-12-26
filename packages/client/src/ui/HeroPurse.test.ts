import { newHeroes, starUpCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PartGap } from "../game/lazyPart";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { HeroCollection } from "./HeroCollection";
import { HeroPurse } from "./HeroPurse";
import { HeroPurseSheets } from "./HeroPurseSheets";
import { HeroStarUp } from "./HeroStarUp";
import { HeroTeam } from "./HeroTeam";
import { HeroPurse as PurseOnDemand } from "./OnDemandViews";
import { ScreenLegend } from "./ScreenLegend";
import { propsOf } from "./heldHooks.fixture";
import { button, growing, grown, rich, spy } from "./heroGrowth.fixture";

const HERO = "heros-limule";
const cost = starUpCost(HERO, grown(1));
if (cost === null) throw new Error("une étoile attendue");
const READY = rich(HERO, grown(1), cost.cells, cost.amber);
const SHORT = rich(HERO, grown(1), cost.cells - 3, cost.amber);
const nothing = (): void => undefined;

const tongue = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(HeroPurse, { state, lang: "fr", onOpen: nothing }));

const sheet = (state: PlayerState, open: "list" | typeof HERO = "list"): string =>
  renderToStaticMarkup(
    createElement(HeroPurseSheets, {
      ...{ state, open, lang: "fr", send: spy(true).send },
      ...{ onOpen: nothing, onChests: nothing },
    }),
  );

const team = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTeam, {
      ...{ state, lang: "fr", help: null },
      ...{ onOpenHero: nothing, onCollection: nothing, onChests: nothing },
      onOrder: () => true,
    }),
  );

const placed = (state: PlayerState): PlayerState => ({
  ...state,
  heroes: { ...state.heroes, offense: HERO },
});

describe("la languette sous les ressources (conseil 63)", () => {
  it("une étoile payable s'écrit en étoile pleine et en chiffre ; sinon le héros et ses essences", () => {
    expect(tongue(READY)).toContain('data-testid="purse-stars"');
    expect(tongue(READY)).not.toContain('data-testid="purse-near"');
    const near = tongue(SHORT);
    expect(near).toContain('data-testid="purse-near"');
    expect(near).toContain(`${String(cost.cells - 3)}<small>/${String(cost.cells)}</small>`);
    expect(near).not.toContain('data-testid="purse-stars"');
  });

  it("elle a un nom entier pour qui ne la voit pas", () => {
    expect(tongue(READY)).toMatch(/<button[^>]*aria-label="Ambre[^"]*1 étoile à ajouter\."/);
  });

  it("sur la carte, l'en-tête passe devant l'eau sans couvrir sa première ligne", () => {
    const css = readSheet("../ui/Counters.css");
    expect(ruleOf(css, ".counters.is-over-map")).toContain("var(--layer-tabs)");
    const line = ".page:has(.is-over-map) :is(.season-day, .season-countdown, .info-rail";
    const above = css.slice(css.indexOf(line)).split("}", 1)[0] ?? "";
    expect(above).toContain(".account-open");
    expect(above).toContain("var(--layer-menu)");
  });

  it("sa zone de toucher fait 44 px, et laisse le toucher aux ressources (G-48)", () => {
    const css = readSheet("../ui/HeroPurse.css");
    const zone = ruleOf(css, ".hero-purse-button::after");
    expect(zone).toContain("height: var(--touch)");
    expect(zone).toContain("z-index: -1");
  });
});

describe("la languette sous le doigt et la souris", () => {
  it("la languette répond à l'appui et au survol, au téléphone comme à l'ordinateur (G-10, G-12)", () => {
    expect(tongue(READY)).toContain('class="glyph-button hero-purse-button"');
    const css = readSheet("../ui/HeroPurse.css");
    const wide = css.indexOf("@media (min-width: 1100px)");
    expect(css.slice(wide)).toMatch(
      /@media \(hover: hover\) \{\s*\.hero-purse-button:hover:not\(:disabled\) \{\s*background: var\(--raised\);/,
    );
    for (const still of ["transform", "z-index"])
      expect(ruleOf(css, ".hero-purse-button")).not.toContain(still);
  });
});

describe("la languette qui ne vient pas (F-05)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("la languette qui ne vient pas propose de réessayer, puis de recharger ; en erreur, elle ne pose pas l'écran de panne dans l'en-tête", () => {
    const reload = vi.fn();
    vi.stubGlobal("window", { location: { reload } });
    const retry = vi.fn();
    const part = PurseOnDemand({ state: READY, lang: "fr", onOpen: nothing });
    const { still } = part.props as { readonly still: (gap: PartGap) => unknown };
    const shown = (gap: PartGap) => {
      const gapButton = still(gap) as ReactElement<{ children: string; onClick: () => void }>;
      expect(gapButton.type).toBe("button");
      return gapButton.props;
    };
    expect(still({ kind: "waiting" })).toBeNull();
    const first = shown({ kind: "missing", tries: 1, retry });
    expect(first.children).toBe("Réessayer");
    first.onClick();
    expect(retry).toHaveBeenCalledOnce();
    for (const gap of [{ kind: "missing", tries: 2, retry }, { kind: "crashed" }] as const) {
      const last = shown(gap);
      expect(last.children).toBe("Recharger");
      last.onClick();
    }
    expect(reload).toHaveBeenCalledTimes(2);
    expect(retry).toHaveBeenCalledOnce();
  });

  it("son bouton se touche au doigt dans l'en-tête, et ses règles viennent sans son morceau", () => {
    const rule = ruleOf(readSheet("../ui/OnDemand.css"), ".hero-purse-gap");
    expect(rule).toContain("position: absolute");
    expect(rule).toContain("pointer-events: auto");
  });
});

describe("la liste des héros et de leurs essences", () => {
  it("chaque héros se touche, et le point d'or est sur ceux qui sont prêts", () => {
    const html = sheet(READY);
    expect(html).toContain(`data-testid="purse-hero-${HERO}"`);
    expect(html.match(/data-testid="purse-gauge"/g)).toHaveLength(2);
    expect(html).toContain("wait-dot");
    expect(html).toContain("Une étoile à ajouter");
    expect(sheet(SHORT)).not.toContain("wait-dot");
  });

  it("dans la liste, le prix qui manque est marqué, l'autre non (G-20)", () => {
    const missing = (state: PlayerState): readonly boolean[] =>
      [...sheet(state).matchAll(/<span[^>]*data-testid="purse-gauge"[^>]*>/g)].map(([tag]) =>
        tag.includes("data-missing"),
      );
    expect(missing(SHORT)).toEqual([true, false]);
    expect(missing(rich(HERO, grown(1), cost.cells, cost.amber - 1))).toEqual([false, true]);
    expect(missing(READY)).toEqual([false, false]);
  });

  it("dans une liste étroite, deux jauges passent à la ligne plutôt que de se toucher", () => {
    const css = readSheet("../ui/HeroPurseSheets.css");
    expect(ruleOf(css, ".hero-purse-price")).toContain("flex-wrap: wrap");
    expect(ruleOf(css, ".hero-purse-price > *")).toContain("min-width: max-content");
  });

  it("la liste a son « ? », qui nomme chaque icône montrée et aucune autre (G-60)", () => {
    const named = (state: PlayerState) => {
      const page = HeroPurseSheets({
        ...{ state, open: "list", lang: "fr", send: spy(true).send },
        ...{ onOpen: nothing, onChests: nothing },
      });
      const list = page.type as (props: unknown) => unknown;
      const legend = propsOf(list(page.props), ScreenLegend);
      expect(legend?.gesture).toBe("legendPurse");
      return legend?.entries() ?? [];
    };
    const drawn = (state: PlayerState): readonly string[] => {
      const icons = [...sheet(state).matchAll(/data-icon="([^"]+)"/g)].map(([, id]) => id ?? "");
      return [...new Set(icons)].filter((id) => !["help", "close", "next"].includes(id)).sort();
    };
    for (const state of [READY, SHORT, growing({ amber: 5 })]) {
      const entries = named(state);
      const dot = entries.filter((entry) => entry.look?.includes("wait-dot"));
      const icons = entries.filter((entry) => !dot.includes(entry)).map((entry) => entry.id);
      expect([...icons].sort()).toEqual(drawn(state));
      expect(dot).toHaveLength(sheet(state).includes("wait-dot") ? 1 : 0);
    }
    expect(named(growing({ amber: 5 })).map((entry) => entry.id)).toEqual(["amber"]);
  });

  it("sans héros, elle dit d'où ils viennent et y mène", () => {
    const html = sheet(growing({ amber: 5 }));
    expect(html).toContain("Aucun héros pour l’instant");
    expect(html).toContain("Ouvrir vos coffres");
  });

  it("un héros touché remplace la liste : jamais deux fenêtres (G-18)", () => {
    const html = sheet(READY, HERO);
    expect(html.match(/role="dialog"/g)).toHaveLength(1);
    expect(html).toContain('data-testid="hero-sheet"');
  });
});

describe("le chemin du point d'or, du Symbiosome au bouton", () => {
  it("à la place du héros prêt ; sinon à la porte de la collection, puis sur sa carte", () => {
    const seated = team(placed(READY));
    expect(seated).toMatch(/data-testid="hero-place-offense".*?data-testid="star-dot"/s);
    expect(seated.match(/data-testid="star-dot"/g)).toHaveLength(1);
    const free = team(READY);
    expect(free).toMatch(/data-testid="hero-collection-door".*?data-testid="star-dot"/s);
    expect(free).toMatch(/aria-label="Voir la collection[^"]*Une étoile à ajouter\."/);
    expect(team(placed(SHORT))).not.toContain("star-dot");
    const cards = renderToStaticMarkup(
      createElement(HeroCollection, {
        ...{ state: READY, lang: "fr", onOpenHero: nothing, onBack: nothing },
      }),
    );
    expect(cards.match(/data-testid="star-dot"/g)).toHaveLength(1);
  });

  it("sur le bouton « Ajouter une étoile », et nulle part quand il est éteint", () => {
    const shown = (state: PlayerState) => ({
      ...{ state, lang: "fr" as const, hero: HERO as HeroId, send: spy(true).send },
      ...{ ready: () => true, onStar: nothing, onChests: nothing },
    });
    const html = (state: PlayerState) =>
      renderToStaticMarkup(createElement(HeroStarUp, shown(state)));
    expect(html(READY)).toContain("star-dot");
    expect(html(SHORT)).not.toContain("star-dot");
    expect(button(HeroStarUp(shown(READY)), "hero-star-up")).toBeDefined();
  });

  it("rien avant le palier des étoiles, ni quand toutes sont prises (F-03)", () => {
    const early = placed({ ...READY, tier: 3 });
    expect(team(early)).not.toContain("star-dot");
    const done = growing({
      ...{ owned: { [HERO]: grown(1, HEROES.maxStars) }, amber: 10 ** 6, offense: HERO },
      cells: { ...newHeroes().cells, [HERO]: 10 ** 4 },
    });
    expect(team(done)).not.toContain("star-dot");
  });
});
