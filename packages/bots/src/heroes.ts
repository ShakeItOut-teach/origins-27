/**
 * Ce que le robot ramasse à chaque connexion (coffres, quêtes) et ce qu'il fait de ses héros
 * (ADR 0135), comme un joueur avisé : il ouvre ses coffres,
 * met à chaque place son héros le plus fort (jamais un héros de mouvement : il se bat), et fait
 * monter avec son ambre celui qui mène les attaques, puis celui qui garde la cellule. Il ne
 * dévore pas : c'est un choix de joueur, que le robot ne mesure pas encore.
 */
import { HERO_ORDER_TYPES, heroPower, slotAccepts } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { HeroId, HeroSlot, Order } from "@o27/data";
import { previews, type PathPreview } from "./paths";

/**
 * Les ordres des héros ne sont pas encore ouverts en ligne (ADR 0077) : le robot les joue avec
 * l'aperçu, que le serveur ne passe jamais.
 */
export function heroPreview(order: Order): boolean {
  return HERO_ORDER_TYPES.includes(order.type);
}

/** L'aperçu d'un ordre du robot : celui des 27 chemins s'il les joue, celui des héros toujours. */
export function previewFor(paths: PathPreview | undefined, order: Order): boolean {
  return previews(paths) || heroPreview(order);
}

/** Le héros le plus fort que le robot possède pour cette place ; `null` s'il n'en a aucun. */
function strongest(state: PlayerState, slot: HeroSlot): HeroId | null {
  let best: HeroId | null = null;
  let bestPower = -1;
  for (const hero of HERO_IDS) {
    const owned = state.heroes.owned[hero];
    const role = HEROES.heroes[hero].role;
    if (owned === undefined || role === "movement" || !slotAccepts(role, slot)) continue;
    const power = heroPower(hero, owned);
    if (power > bestPower) {
      best = hero;
      bestPower = power;
    }
  }
  return best;
}

/** Le prochain ordre des héros, ou `null` quand il n'y a plus rien d'utile à faire. */
export function nextHeroOrder(state: PlayerState): Order | null {
  const heroes = state.heroes;
  if (heroes.chests > 0) {
    return { type: "openHeroChest", count: Math.min(heroes.chests, HEROES.openAtOnce) };
  }
  for (const slot of HERO_SLOTS) {
    const best = strongest(state, slot);
    // Un héros mixte ne quitte pas l'autre place pour celle-ci.
    const other = slot === "offense" ? heroes.defense : heroes.offense;
    if (best !== null && best !== heroes[slot] && best !== other) {
      return { type: "assignHero", slot, hero: best };
    }
  }
  if (state.tier < HEROES.growTier) return null;
  for (const slot of HERO_SLOTS) {
    const hero = heroes[slot];
    const owned = hero === null ? undefined : heroes.owned[hero];
    if (hero === null || owned === undefined || owned.level >= HEROES.maxLevel) continue;
    const cost = HEROES.rarities[HEROES.heroes[hero].rarity].amberPerLevel * owned.level;
    if (heroes.amber >= cost) return { type: "levelUpHero", hero };
  }
  return null;
}

/**
 * Tout ce qui se ramasse à une connexion : les coffres de récompense, les quêtes faites, puis les
 * héros (ouvrir, placer, faire monter) tant qu'il y a quelque chose à faire. `state` relit la
 * partie après chaque ordre ; `send` dit si l'ordre a été accepté.
 */
export function collectRewards(state: () => PlayerState, send: (order: Order) => boolean): void {
  for (let guard = 0; guard < 6 && state().chests.length > 0; guard++) {
    send({ type: "openReward", index: 0 });
  }
  (state().quests?.items ?? []).forEach((quest, index) => {
    if (!quest.claimed && quest.progress >= quest.target) send({ type: "claimQuest", index });
  });
  for (let guard = 0; guard < 60; guard++) {
    const order = nextHeroOrder(state());
    if (order === null || !send(order)) break;
  }
}
