/**
 * Les chances des coffres de héros sur une saison (ADR 0135), mesurées avec les vrais tirages du
 * moteur : pour chaque joueur simulé, ses coffres ouverts dix par dix, puis, par rareté, la part
 * des joueurs qui en ont au moins un. Refaire la mesure de l'ADR : `heroChances(400, 172)`
 * (10 coffres d'arrivée et 6 par jour pendant 27 jours).
 */
import { createPlayer, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_RARITIES } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";

/** Les raretés qu'un joueur possède après avoir ouvert ce nombre de coffres. */
function raritiesAfter(seed: number, chests: number): Set<HeroRarity> {
  const born = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  let state: PlayerState = { ...born, heroes: { ...born.heroes, chests } };
  while (state.heroes.chests > 0) {
    const step = openHeroChests(state, HEROES.openAtOnce);
    if ("error" in step) break;
    state = step.state;
  }
  const owned = Object.keys(state.heroes.owned) as HeroId[];
  return new Set(owned.map((hero) => HEROES.heroes[hero].rarity));
}

/** Pour chaque rareté, la part des joueurs (en %) qui en ont au moins un. */
export function heroChances(players: number, chests: number): Record<HeroRarity, number> {
  const counts = Object.fromEntries(HERO_RARITIES.map((rarity) => [rarity, 0])) as Record<
    HeroRarity,
    number
  >;
  for (let player = 1; player <= players; player++) {
    for (const rarity of raritiesAfter(player * 7919, chests)) counts[rarity] += 1;
  }
  const share = (count: number) => Math.round((count * 1000) / players) / 10;
  return Object.fromEntries(
    HERO_RARITIES.map((rarity) => [rarity, share(counts[rarity])]),
  ) as Record<HeroRarity, number>;
}
