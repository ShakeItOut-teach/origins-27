import { BALANCE, EVOLUTION_IDS, HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { EvolutionId, HeroId, HeroRole, HeroSlot, StatId } from "@o27/data";
import { heroHousePercent } from "./buildings";
import { isHeroAway } from "./sortie-hero";
import { evolutionPercent } from "./evolutions";
import type {
  GameEvent,
  Heroes,
  Marches,
  OrderErrorCode,
  OwnedHero,
  PlayerState,
  Step,
} from "./types";

type Outcome = Step | { readonly error: OrderErrorCode };

/** Les héros d'une partie neuve : rien, sauf les coffres d'arrivée. */
export function newHeroes(): Heroes {
  return {
    amber: 0,
    chests: HEROES.arrivalChests,
    arrival: HEROES.arrivalChests,
    bonus: 0,
    opened: 0,
    bonusOpened: 0,
    cells: Object.fromEntries(HERO_IDS.map((id) => [id, 0])) as Record<HeroId, number>,
    owned: {},
    offense: null,
    defense: null,
  };
}

export function heroPower(hero: HeroId, owned: OwnedHero): number {
  const { base, perLevel } = HEROES.rarities[HEROES.heroes[hero].rarity];
  const grown = base + perLevel * (owned.level - 1);
  return Math.floor((grown * (100 + HEROES.starPercent * owned.stars)) / 100);
}

export interface HeroGift {
  readonly stat: StatId;
  readonly percent: number;
}

export function heroGifts(hero: HeroId, stars: number): readonly HeroGift[] {
  const { unique, power } = HEROES.heroes[hero];
  const own = unique === null ? [] : [unique];
  if (power === null) return own;
  const grown = HEROES.powers[power].map(({ stat, percent, perStar }) => ({
    stat,
    percent: percent + perStar * stars,
  }));
  return [...own, ...grown];
}

export function giftPercent(hero: HeroId, stars: number, stat: StatId): number {
  return heroGifts(hero, stars).reduce(
    (sum, gift) => (gift.stat === stat ? sum + gift.percent : sum),
    0,
  );
}

/** Une place accepte-t-elle ce rôle : l'attaque devant, la défense derrière, les autres partout. */
export function slotAccepts(role: HeroRole, slot: HeroSlot): boolean {
  if (role === "attack") return slot === "offense";
  if (role === "defense") return slot === "defense";
  return true;
}

/** Ce que la force d'un héros renforce, à cette place. */
function mainStat(role: HeroRole, slot: HeroSlot): StatId {
  if (role === "movement") return "travelTime";
  return slot === "offense" ? "attack" : "defense";
}

/**
 * La recherche qui renforce le héros de cette statistique (propriétaire, 19/12/2026) : la Férocité
 * l'offensif, la Ténacité le défensif, le Courant porteur celui de mouvement.
 */
const STRENGTH_STAT: Readonly<Partial<Record<StatId, StatId>>> = {
  attack: "heroAttack",
  defense: "heroDefense",
  travelTime: "heroSpeed",
};

/** Les recherches des héros : celles qui renforcent la force d'un héros en place (ADR 0145). */
export const HERO_RESEARCH: readonly EvolutionId[] = EVOLUTION_IDS.filter((id) =>
  Object.values(STRENGTH_STAT).includes(BALANCE.evolutions[id].stat),
);

/** Ce que les recherches ajoutent à la force d'un héros qui renforce cette statistique, en %. */
export function heroStrengthPercent(state: PlayerState, stat: StatId): number {
  const strength = STRENGTH_STAT[stat];
  return strength === undefined ? 0 : evolutionPercent(state, strength);
}

/**
 * Ce que la force d'un héros donne à cette place : la statistique, et combien en pour cent. Avec
 * la partie, la force est renforcée par la recherche de sa place ; sans elle, la force seule. Ce
 * chiffre ne tient pas compte du plafond de l'armée (`heroSlotBonusIn` le donne).
 */
export function heroSlotBonus(
  hero: HeroId,
  owned: OwnedHero,
  slot: HeroSlot,
  state?: PlayerState,
): { readonly stat: StatId; readonly percent: number } {
  const stat = mainStat(HEROES.heroes[hero].role, slot);
  const grown = 100 + (state === undefined ? 0 : heroStrengthPercent(state, stat));
  const power = heroPower(hero, owned);
  return { stat, percent: Math.trunc(slotHundredths(stat, power, grown) / 100) };
}

function slotHundredths(stat: StatId, power: number, grown: number): number {
  return stat === "travelTime"
    ? -Math.trunc((power * HEROES.movementPercent * grown) / 1000)
    : Math.trunc((power * grown) / 10);
}

export interface SlotForce {
  readonly stat: StatId;
  readonly hundredths: number;
}

export function heroSlotForce(
  state: PlayerState,
  slot: HeroSlot,
  hero: HeroId,
  owned: OwnedHero,
): SlotForce {
  const stat = mainStat(HEROES.heroes[hero].role, slot);
  const grown = 100 + heroStrengthPercent(state, stat);
  return { stat, hundredths: slotHundredths(stat, heroPower(hero, owned), grown) };
}

export function leftDefense(state: PlayerState, slot: HeroSlot): boolean {
  return slot === "defense" && isHeroAway(state, state.heroes.defense);
}

export function heroHundredths(state: PlayerState, stat: StatId): number {
  let total = heroHousePercent(state, stat) * 100;
  for (const slot of HERO_SLOTS) {
    const hero = state.heroes[slot];
    const owned = hero === null ? undefined : state.heroes.owned[hero];
    if (hero === null || owned === undefined || leftDefense(state, slot)) continue;
    const force = heroSlotForce(state, slot, hero, owned);
    if (force.stat === stat) total += force.hundredths;
    total += giftPercent(hero, owned.stars, stat) * 100;
  }
  return total;
}

export function heroPercent(state: PlayerState, stat: StatId): number {
  let total = heroHousePercent(state, stat);
  for (const slot of HERO_SLOTS) {
    const hero = state.heroes[slot];
    const owned = hero === null ? undefined : state.heroes.owned[hero];
    if (hero === null || owned === undefined || leftDefense(state, slot)) continue;
    const bonus = heroSlotBonus(hero, owned, slot, state);
    if (bonus.stat === stat) total += bonus.percent;
    total += giftPercent(hero, owned.stars, stat);
  }
  return total;
}

/** La première place libre qui accepte ce héros, s'il y en a une. */
function freeSlot(heroes: Heroes, hero: HeroId): HeroSlot | null {
  const role = HEROES.heroes[hero].role;
  return HERO_SLOTS.find((slot) => heroes[slot] === null && slotAccepts(role, slot)) ?? null;
}

export function gainHero(heroes: Heroes, hero: HeroId, at: number, events: GameEvent[]): Heroes {
  if (heroes.owned[hero] !== undefined) {
    const cells = heroCellsNeeded(hero);
    events.push({ type: "heroDoubled", at, hero, cells });
    return { ...heroes, cells: { ...heroes.cells, [hero]: heroes.cells[hero] + cells } };
  }
  events.push({ type: "heroGained", at, hero });
  const gained = {
    ...heroes,
    owned: { ...heroes.owned, [hero]: { level: 1, stars: 0, experience: 0 } },
  };
  const slot = freeSlot(gained, hero);
  return slot === null ? gained : { ...gained, [slot]: hero };
}

export function heroCellsNeeded(hero: HeroId): number {
  return HEROES.rarities[HEROES.heroes[hero].rarity].cells;
}

export function addCells(
  heroes: Heroes,
  hero: HeroId,
  count: number,
  context: { readonly at: number; readonly events: GameEvent[] },
): Heroes {
  const need = heroCellsNeeded(hero);
  const cells = heroes.cells[hero] + count;
  const forms = heroes.owned[hero] === undefined && cells >= need;
  const kept = { ...heroes, cells: { ...heroes.cells, [hero]: forms ? cells - need : cells } };
  return forms ? gainHero(kept, hero, context.at, context.events) : kept;
}

/** Mettre un héros à une place (il quitte l'autre s'il y était), ou la vider. */
function withoutLead(marches: Marches, hero: HeroId): Marches {
  if (marches.plans.every((plan) => plan.hero !== hero)) return marches;
  const plans = marches.plans.map((plan) => (plan.hero === hero ? { ...plan, hero: null } : plan));
  return { ...marches, plans };
}

export function assignHero(state: PlayerState, slot: HeroSlot, hero: HeroId | null): Outcome {
  const heroes = state.heroes;
  if (hero === null)
    return { state: { ...state, heroes: { ...heroes, [slot]: null } }, events: [] };
  if (heroes.owned[hero] === undefined) return { error: "noHero" };
  if (!slotAccepts(HEROES.heroes[hero].role, slot)) return { error: "wrongSlot" };
  const other: HeroSlot = slot === "offense" ? "defense" : "offense";
  const freed = heroes[other] === hero ? { ...heroes, [other]: null } : heroes;
  const marches = withoutLead(state.marches, hero);
  return { state: { ...state, marches, heroes: { ...freed, [slot]: hero } }, events: [] };
}
