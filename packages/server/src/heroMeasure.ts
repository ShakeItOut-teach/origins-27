/**
 * La mesure des héros (règle C-17, ADR 0135) : ce que les joueurs gagnent et font de leurs héros.
 * Des totaux par saison, sans le joueur : ni compte, ni place, ni nom (règle B-18). La base les
 * garde, toutes celles d'un ordre en un seul appel (`noter_heros_lot`, règle B-12) ; un gardien
 * les lit dans les statistiques (`statistiques_heros`).
 */
import { FIGHT_FOES, HERO_RESEARCH, amberOf, experienceOf } from "@o27/core";
import type { FightFoe, GameEvent, PlayerState } from "@o27/core";
import { plannedLead } from "@o27/core/marches-page";
import {
  CHEST_RANKS,
  CONTEST_THEME_IDS,
  ESSENCE_SOURCES,
  HEROES,
  HERO_RARITIES,
  OrderRequestSchema,
} from "@o27/data";
import type {
  ChestRank,
  ContestTheme,
  EssenceSource,
  EvolutionId,
  HeroRarity,
  Order,
} from "@o27/data";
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

/** Les recherches des héros, telles que le moteur les applique (`HERO_RESEARCH`). */
export { HERO_RESEARCH };

export const essencesMeasure = (source: EssenceSource): string => `essences:${source}`;

export const experienceMeasure = (foe: FightFoe): string => `experience:${foe}`;

export const themeMeasure = (theme: ContestTheme): string => `contest:${theme}`;

/** Le nom d'une recherche des héros lancée. */
export const researchMeasure = (id: EvolutionId): string => `research:${id}`;

const MEASURES: readonly string[] = [
  "chests:earned",
  "chests:league",
  "chests:contest",
  "chests:opened",
  "league:opened",
  "contest:opened",
  ...CONTEST_THEME_IDS.map(themeMeasure),
  ...CHEST_RANKS.map(rankMeasure),
  "boosts:chests",
  ...HERO_RARITIES.map(rarityMeasure),
  "hero:placed",
  "hero:starred",
  "hero:devoured",
  ...FIGHT_FOES.map(experienceMeasure),
  ...ESSENCE_SOURCES.map(essencesMeasure),
  "essences:waiting",
  "hero:followed",
  "hero:byFights",
  "amber:earned",
  "amber:spent",
  ...HERO_RESEARCH.map(researchMeasure),
];

type Add = (measure: string, amount: number) => void;

function countReward(event: GameEvent, add: Add): void {
  if (event.type !== "rewardOpened") return;
  if (event.kind !== "league" && event.kind !== "contest") return;
  add(`${event.kind}:opened`, 1);
  add(`chests:${event.kind}`, event.loot.heroChests ?? 0);
}

function countEssences(event: GameEvent, add: Add): void {
  if (!("essences" in event)) return;
  for (const source of ESSENCE_SOURCES) {
    add(essencesMeasure(source), event.essences.gains[source] ?? 0);
  }
  if (event.essences.hero === null) add("essences:waiting", event.essences.waiting);
}

/** Les totaux des événements d'un ordre : ce qui se compte, et combien. */
function totals(events: readonly GameEvent[]): Map<string, number> {
  const sums = new Map<string, number>();
  const add = (measure: string, amount: number) => {
    if (amount > 0) sums.set(measure, (sums.get(measure) ?? 0) + amount);
  };
  for (const event of events) {
    add("amber:earned", amberOf(event));
    if (event.type === "heroChestsEarned") add("chests:earned", event.count);
    countReward(event, add);
    if (event.type === "contestEnded" && event.score > 0) add(themeMeasure(event.theme), 1);
    if (event.type === "heroChestOpened") {
      add("chests:opened", 1);
      add(rankMeasure(event.rank), 1);
      add("boosts:chests", event.boosts);
      add("amber:earned", event.amber);
    }
    if (event.type === "heroGained" || event.type === "heroDoubled") {
      add(rarityMeasure(HEROES.heroes[event.hero].rarity), 1);
    }
    if (event.type === "heroStarred") {
      add("hero:starred", 1);
      add("amber:spent", event.amber);
    }
    if (event.type === "heroDevoured") add("hero:devoured", 1);
    if (event.type === "heroGained" && event.byFights === true) add("hero:byFights", 1);
    countEssences(event, add);
    if (!("trained" in event)) continue;
    const foe = experienceOf(event)?.foe;
    if (foe !== undefined) add(experienceMeasure(foe), event.trained.experience);
  }
  return sums;
}

function counted(sums: ReadonlyMap<string, number>): HeroMeasure[] {
  return MEASURES.flatMap((measure) => {
    const amount = sums.get(measure);
    return amount === undefined ? [] : [{ measure, amount }];
  });
}

export function catchUpMeasures(events: readonly GameEvent[]): HeroMeasure[] {
  return counted(totals(events));
}

function placesHero(order: Order | null, before: PlayerState | null): boolean {
  if (order?.type === "assignHero") return order.hero !== null;
  if (order?.type !== "setMarch" || order.hero === null || before === null) return false;
  return plannedLead(before, order.march) !== order.hero;
}

export function heroMeasures(
  body: unknown,
  reply: OrderReply,
  before: PlayerState | null = null,
): HeroMeasure[] {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return [];
  const sums = totals(reply.outcome.events);
  const parsed = OrderRequestSchema.safeParse(body);
  const order = parsed.success ? parsed.data.order : null;
  if (placesHero(order, before)) sums.set("hero:placed", 1);
  if (order?.type === "followHero") sums.set("hero:followed", 1);
  if (order?.type === "research" && HERO_RESEARCH.includes(order.evolution)) {
    sums.set(researchMeasure(order.evolution), 1);
  }
  return counted(sums);
}
