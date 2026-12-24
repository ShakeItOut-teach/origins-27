import { createPlayer, drawQuests, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { HeroView } from "../game/heroView";
import { translate } from "../game/text";
import { HeroesView } from "./HeroesView";
import { HeroMedal, HeroPlate } from "./HeroPlate";

function player(tier: number): PlayerState {
  const base = createPlayer(7, 0, 1000);
  const before = { ...base, tier, quests: tier >= 8 ? drawQuests(base, 0) : null };
  const step = openHeroChests(before, HEROES.openAtOnce);
  if ("error" in step) throw new Error(step.error);
  return step.state;
}

const page = (state: PlayerState, view: HeroView): string =>
  renderToStaticMarkup(
    createElement(HeroesView, {
      state,
      lang: "fr",
      view,
      send: () => ({ ok: false, error: "tier" }) as never,
      onView: () => undefined,
    }),
  );

/** Combien de fois ce morceau est écrit dans la page. */
const count = (html: string, part: string): number => html.split(part).length - 1;

describe("les pages des héros : l'équipe d'abord, la collection derrière ses icônes (ADR 0139)", () => {
  it("la page d'arrivée : l'équipe avant les coffres, la porte de la collection, un seul « ? »", () => {
    const html = page(player(8), "chests");
    const door = html.indexOf('data-testid="hero-collection-door"');
    expect(door).toBeGreaterThan(-1);
    expect(door).toBeLessThan(html.indexOf('data-testid="hero-chests"'));
    expect(count(html, 'data-testid="legend-open"')).toBe(1);
    // La légende fermée n'est pas dans la page : elle n'est calculée qu'ouverte.
    expect(html).not.toContain('data-testid="legend"');
    expect(count(html, 'class="button"')).toBeLessThanOrEqual(1);
  });

  it("les coffres : un seul garanti à l'écran et dans les noms lus, le Légendaire", () => {
    const { arrivalChests, legendaryGuaranteed } = HEROES;
    const { heroes, ...rest } = player(8);
    for (const ordinary of [0, 24, 25, 49, 74]) {
      const opened = arrivalChests + ordinary;
      const html = page({ ...rest, heroes: { ...heroes, chests: 3, opened } }, "chests");
      const left = legendaryGuaranteed.every - (ordinary % legendaryGuaranteed.every);
      const [name] = /aria-label="[^"]*garanti[^"]*"/.exec(html) ?? [];
      expect(count(html, 'data-testid="hero-guaranteed"')).toBe(1);
      expect(count(html.toLowerCase(), "garanti")).toBe(1);
      expect(name).toContain(translate("fr", "heroRarity.legendary"));
      expect(name).toContain(left === 1 ? "au prochain coffre" : `dans ${String(left)} coffres`);
      expect(count(html, 'class="hero-ticks"')).toBe(1);
    }
  });

  it("la collection : un bouton pour revenir, son « ? », chaque héros nommé", () => {
    const html = page(player(0), "collection");
    expect(count(html, 'data-testid="legend-open"')).toBe(1);
    expect(html).toContain('aria-label="Retour');
    expect(html).not.toContain('data-testid="hero-chests"');
  });
});

describe("le titre des pages des héros (ADR 0128)", () => {
  it("les coffres et la collection ont chacun leur titre lu à voix haute", () => {
    const titleOf = (view: HeroView): readonly string[] =>
      [...page(player(8), view).matchAll(/<h2[^>]*data-testid="page-title"[^>]*>([^<]*)</g)].map(
        ([, title]) => title ?? "",
      );
    expect(titleOf("chests")).toEqual([translate("fr", "rub.chests")]);
    expect(titleOf("collection")).toEqual([translate("fr", "rub.collection")]);
  });
});

describe("un héros pas encore obtenu porte le cadenas (G-07)", () => {
  it("le cadenas sur la silhouette ; plus de cadenas une fois le héros obtenu", () => {
    const hero = "heros-megalodon";
    const medal = (unknown: boolean) =>
      renderToStaticMarkup(createElement(HeroMedal, { hero, unknown }));
    const plate = (unknown: boolean) =>
      renderToStaticMarkup(createElement(HeroPlate, { hero, lang: "fr", unknown }));
    expect(medal(true)).toContain('data-testid="hero-lock"');
    expect(plate(true)).toContain('data-testid="hero-lock"');
    expect(medal(false)).not.toContain('data-testid="hero-lock"');
    expect(plate(false)).not.toContain('data-testid="hero-lock"');
  });

  it("dans la collection, un cadenas par héros manquant, aucun sur les héros obtenus", () => {
    const state = player(0);
    const html = page(state, "collection");
    const missing = HERO_IDS.filter((id) => state.heroes.owned[id] === undefined);
    expect(missing.length).toBeGreaterThan(0);
    expect(count(html, 'data-testid="hero-lock"')).toBe(missing.length);
  });
});
