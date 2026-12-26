import { createPlayer } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";
import { HeroTeam } from "./HeroTeam";
import { walk } from "./heldHooks.fixture";

const ATTACKER: HeroId = "heros-limule";
const nothing = (): void => undefined;

function player(owned: readonly HeroId[]): PlayerState {
  const base = createPlayer(7, 0, 1000);
  const one = { level: 1, stars: 0, experience: 0 };
  const heroes: Heroes = {
    ...base.heroes,
    owned: Object.fromEntries(owned.map((hero) => [hero, one])),
  };
  return { ...base, tier: 8, heroes };
}

const team = (state: PlayerState, onOrder: (order: Order) => boolean = () => true) => ({
  ...{ state, lang: "fr" as const, help: null, onOrder },
  ...{ onOpenHero: nothing, onCollection: nothing, onChests: nothing },
});

const body = (state: PlayerState, hero: HeroId): string =>
  renderToStaticMarkup(
    createElement(HeroSheetBody, {
      state,
      lang: "fr",
      hero,
      send: () => ({ ok: true }) as never,
      onChests: nothing,
    }),
  );

describe("ce que l'équipe montre d'un héros en place", () => {
  it("l'équipe ne montre les étoiles qu'au palier qui les ouvre (F-03)", () => {
    const base = player([ATTACKER]);
    const heroes = { ...base.heroes, offense: ATTACKER };
    const shown = (tier: number): string =>
      renderToStaticMarkup(createElement(HeroTeam, team({ ...base, tier, heroes })));
    expect(shown(HEROES.growTier - 1)).toContain("Limule");
    expect(shown(HEROES.growTier - 1)).not.toContain('class="hero-stars"');
    expect(shown(HEROES.growTier)).toContain('class="hero-stars"');
  });
});

describe("le bouton d'une place vide", () => {
  it("vers les coffres quand aucun héros trouvé n'y va, ou qu'aucun n'est trouvé", () => {
    type Part = ReactElement<{ readonly slot?: string; readonly onClick?: () => void }>;
    const drawn = (part: Part): Part[] =>
      walk((part.type as (props: unknown) => unknown)(part.props)) as Part[];
    const press = (state: PlayerState): readonly string[] => {
      const went: string[] = [];
      const page = HeroTeam({
        ...team(state),
        onChests: () => went.push("chests"),
        onCollection: () => went.push("collection"),
      });
      const columns = (walk(page) as Part[]).filter((one) => one.props.slot === "defense");
      const places = columns.flatMap(drawn).filter((one) => one.props.slot === "defense");
      const buttons = places.flatMap(drawn).filter((one) => one.type === "button");
      for (const button of buttons) button.props.onClick?.();
      return went;
    };
    expect(press(player([ATTACKER]))).toEqual(["chests"]);
    expect(press(player([]))).toEqual(["chests"]);
  });
});

describe("la rangée sous une place (conseil 62)", () => {
  const html = (state: PlayerState): string =>
    renderToStaticMarkup(createElement(HeroTeam, team(state)));

  it("elle attend un choix : rien quand le seul héros tient déjà sa place", () => {
    const base = player([ATTACKER]);
    expect(html(base)).toContain('data-testid="strip-offense"');
    expect(html(base)).not.toContain('data-testid="strip-defense"');
    const held = { ...base, heroes: { ...base.heroes, offense: ATTACKER } } as const;
    expect(html(held)).not.toContain('data-testid="strip-offense"');
    expect(html(held)).toContain("Attaque +");
  });

  it("la force ne se lit qu'une fois : sous la place, plus dedans", () => {
    const base = player([ATTACKER, "heros-plesiosaure"]);
    const held = { ...base, heroes: { ...base.heroes, offense: ATTACKER } } as const;
    expect(html(held)).toContain('data-testid="strip-offense-heros-plesiosaure"');
    expect(html(held)).not.toContain('class="fact hero-bonus"');
  });
});

describe("la fiche d'un héros : placer", () => {
  it("ne propose que les places qui prennent le héros", () => {
    const html = body(player([ATTACKER]), ATTACKER);
    expect(html).toContain('data-testid="hero-assign-offense"');
    expect(html).not.toContain('data-testid="hero-assign-defense"');
  });

  it("les étoiles d'un héros : la phrase suit le nombre (G-35)", () => {
    const stars = (n: number, lang: "fr" | "en") =>
      renderToStaticMarkup(createElement(HeroStars, { stars: n, lang }));
    expect(stars(1, "fr")).toContain('aria-label="1 étoile sur 5"');
    expect(stars(1, "en")).toContain('aria-label="1 star out of 5"');
    expect(stars(3, "fr")).toContain('aria-label="3 étoiles sur 5"');
  });
});
