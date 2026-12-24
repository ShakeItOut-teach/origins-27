import { createPlayer } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroStars } from "./HeroPlate";
import { HeroSheetBody } from "./HeroSheetBody";
import { HeroTeam } from "./HeroTeam";

/**
 * Les chemins de l'équipe (C-10) : une place vide mène à la collection si un héros trouvé y va,
 * sinon aux coffres ; la fiche ne propose que les places qui prennent le héros (G-38).
 */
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

/** Le bouton de la place libre : à qui il mène, dans l'arbre rendu par `Place`. */
function freePlaceTarget(state: PlayerState, slot: "offense" | "defense"): string {
  const toCollection = (): string => "collection";
  const toChests = (): string => "chests";
  const tree = HeroTeam({
    state,
    lang: "fr",
    onOpenHero: nothing,
    onCollection: toCollection,
    onChests: toChests,
    help: null,
  });
  const places = (
    isValidElement<{ children: ReactNode }>(tree) ? tree.props.children : []
  ) as ReactNode[];
  const grid = places[0];
  if (!isValidElement<{ children: ReactNode[] }>(grid)) throw new Error("pas de places");
  const place = grid.props.children.find(
    (child) => isValidElement<{ slot: string }>(child) && child.props.slot === slot,
  );
  if (!isValidElement<Parameters<typeof HeroTeam>[0] & { slot: "offense" }>(place))
    throw new Error("pas de place");
  const rendered = (place.type as (props: unknown) => ReactNode)(place.props);
  if (!isValidElement<{ children: ReactNode[] }>(rendered)) throw new Error("pas de rendu");
  const free = rendered.props.children.find(
    (child) => isValidElement(child) && child.type === "button",
  );
  if (!isValidElement<{ onClick: () => string }>(free)) throw new Error("pas de bouton");
  return free.props.onClick();
}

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
    const team = (tier: number): string =>
      renderToStaticMarkup(
        createElement(HeroTeam, {
          state: { ...base, tier, heroes: { ...base.heroes, offense: ATTACKER } },
          lang: "fr",
          onOpenHero: nothing,
          onCollection: nothing,
          onChests: nothing,
          help: null,
        }),
      );
    expect(team(HEROES.growTier - 1)).toContain("Limule");
    expect(team(HEROES.growTier - 1)).not.toContain('class="hero-stars"');
    expect(team(HEROES.growTier)).toContain('class="hero-stars"');
  });
});

describe("une place libre de l'équipe dit le chemin (G-38)", () => {
  it("vers la collection quand un héros trouvé y va", () => {
    expect(freePlaceTarget(player([ATTACKER]), "offense")).toBe("collection");
  });

  it("vers les coffres quand aucun héros trouvé n'y va, ou qu'aucun n'est trouvé", () => {
    expect(freePlaceTarget(player([ATTACKER]), "defense")).toBe("chests");
    expect(freePlaceTarget(player([]), "offense")).toBe("chests");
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
