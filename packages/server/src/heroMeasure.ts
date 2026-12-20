/**
 * La mesure des héros (règle C-17, ADR 0135) : ce que les joueurs gagnent et font de leurs héros.
 * Des totaux par saison, sans le joueur : ni compte, ni place, ni nom (règle B-18). La base les
 * garde (`noter_heros`) ; un gardien les lit dans les statistiques (`statistiques_heros`).
 *
 * Les mesures notées, après un ordre accepté (jamais un ordre rejoué), d'après ses événements :
 * - `chests:earned` : des coffres de héros gagnés (tâches du jour), leur nombre en quantité ;
 * - `chests:opened` : des coffres ouverts, leur nombre en quantité ;
 * - `rank:<rang>` : des coffres ouverts de ce rang (courant, rare, précieux, exceptionnel) ;
 * - `boosts:chests` : les accélérateurs sortis des coffres, leur nombre en quantité ;
 * - `research:<recherche>` : une des trois recherches des héros lancée (Férocité, Rempart,
 *   Courant porteur, ADR 0145) ;
 * - `hero:<rareté>` : des héros obtenus de cette rareté (entiers ou réunis par leurs cellules,
 *   doublons compris), leur nombre en quantité ;
 * - `hero:placed` : un héros mis à une place ;
 * - `amber:earned` et `amber:spent` : l'ambre gagnée au combat, et payée pour monter un héros.
 * Non comptés : le rattrapage d'une visite sans ordre (`/etat`, `handleState`), que la visite
 * écrit sans en rendre les événements, et les duels réglés par le serveur (`war.ts`,
 * `resolveDuel`). La mesure sous-estime donc les coffres gagnés et, surtout, l'ambre gagnée.
 */
import { amberOf } from "@o27/core";
import type { GameEvent } from "@o27/core";
import {
  BALANCE,
  CHEST_RANKS,
  EVOLUTION_IDS,
  HEROES,
  HERO_RARITIES,
  OrderRequestSchema,
} from "@o27/data";
import type { ChestRank, EvolutionId, HeroRarity, StatId } from "@o27/data";
import type { OrderReply } from "./service";

/** Une mesure à ajouter : son nom, et la quantité qui s'ajoute à son total. */
export interface HeroMeasure {
  readonly measure: string;
  readonly amount: number;
}

/** Le nom des héros obtenus de cette rareté. */
export const rarityMeasure = (rarity: HeroRarity): string => `hero:${rarity}`;

/** Le nom des coffres ouverts de ce rang. */
export const rankMeasure = (rank: ChestRank): string => `rank:${rank}`;

/** Ce que renforcent les trois recherches des héros (ADR 0145). */
const HERO_STATS: readonly StatId[] = ["heroAttack", "heroDefense", "heroSpeed"];

/** Les recherches des héros : celles qui renforcent un héros en place. */
export const HERO_RESEARCH: readonly EvolutionId[] = EVOLUTION_IDS.filter((id) =>
  HERO_STATS.includes(BALANCE.evolutions[id].stat),
);

/** Le nom d'une recherche des héros lancée. */
export const researchMeasure = (id: EvolutionId): string => `research:${id}`;

/** Les totaux des événements d'un ordre : ce qui se compte, et combien. */
function totals(events: readonly GameEvent[]): Map<string, number> {
  const sums = new Map<string, number>();
  const add = (measure: string, amount: number) => {
    if (amount > 0) sums.set(measure, (sums.get(measure) ?? 0) + amount);
  };
  for (const event of events) {
    add("amber:earned", amberOf(event));
    if (event.type === "heroChestsEarned") add("chests:earned", event.count);
    if (event.type === "heroChestOpened") {
      add("chests:opened", 1);
      add(rankMeasure(event.rank), 1);
      add("boosts:chests", event.boosts);
    }
    if (event.type === "heroGained") add(rarityMeasure(HEROES.heroes[event.hero].rarity), 1);
    if (event.type === "heroLeveled") add("amber:spent", event.amber);
  }
  return sums;
}

/** Ce qu'un ordre accepté ajoute à la mesure des héros ; rien pour un ordre rejoué. */
export function heroMeasures(body: unknown, reply: OrderReply): HeroMeasure[] {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return [];
  const sums = totals(reply.outcome.events);
  const parsed = OrderRequestSchema.safeParse(body);
  const order = parsed.success ? parsed.data.order : null;
  if (order?.type === "assignHero" && order.hero !== null) sums.set("hero:placed", 1);
  if (order?.type === "research" && HERO_RESEARCH.includes(order.evolution)) {
    sums.set(researchMeasure(order.evolution), 1);
  }
  const names = [
    "chests:earned",
    "chests:opened",
    ...CHEST_RANKS.map(rankMeasure),
    "boosts:chests",
    ...HERO_RARITIES.map(rarityMeasure),
    "hero:placed",
    "amber:earned",
    "amber:spent",
    ...HERO_RESEARCH.map(researchMeasure),
  ];
  return names.flatMap((measure) => {
    const amount = sums.get(measure);
    return amount === undefined ? [] : [{ measure, amount }];
  });
}
