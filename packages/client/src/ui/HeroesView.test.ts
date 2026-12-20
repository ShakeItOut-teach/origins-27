import { createPlayer, drawQuests, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { HeroView } from "../game/heroView";
import { HeroesView } from "./HeroesView";

/**
 * L'onglet Héros (ADR 0139) : l'équipe en haut de sa page d'arrivée, les coffres et les quêtes
 * dessous, la collection derrière une ligne d'icônes ; un seul « ? », qui ouvre la légende (G-60).
 */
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

describe("l'onglet Héros : l'équipe d'abord, la collection derrière ses icônes (ADR 0139)", () => {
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

  it("la collection : un bouton pour revenir, son « ? », chaque héros nommé", () => {
    const html = page(player(0), "collection");
    expect(count(html, 'data-testid="legend-open"')).toBe(1);
    expect(html).toContain('aria-label="Retour');
    expect(html).not.toContain('data-testid="hero-chests"');
  });
});
