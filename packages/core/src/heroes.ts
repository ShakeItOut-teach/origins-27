/**
 * Les héros (ADR 0135) : deux places, l'offensif et le défensif. Un héros donne un bonus connu,
 * sans hasard, qui entre dans la prévision comme dans le combat (ADR 0018) : sa force, qui grandit
 * avec ses niveaux (l'ambre), ses étoiles (les doublons) et les héros qu'il a dévorés, plus un
 * bonus propre à chacun. Le hasard n'est que dans les coffres (`hero-chests.ts`).
 */
import { BALANCE, EVOLUTION_IDS, HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { EvolutionId, HeroId, HeroRole, HeroSlot, StatId } from "@o27/data";
import { heroHousePercent } from "./buildings";
import { isHeroAway } from "./sortie-hero";
import { evolutionPercent } from "./evolutions";
import type { GameEvent, Heroes, OrderErrorCode, OwnedHero, PlayerState, Step } from "./types";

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
    sinceGuaranteed: 0,
    cells: Object.fromEntries(HERO_IDS.map((id) => [id, 0])) as Record<HeroId, number>,
    owned: {},
    offense: null,
    defense: null,
  };
}

/** La force d'un héros, en dixièmes de pour cent : rareté, niveaux, étoiles, héros dévorés. */
export function heroPower(hero: HeroId, owned: OwnedHero): number {
  const rarity = HEROES.rarities[HEROES.heroes[hero].rarity];
  return (
    rarity.base +
    rarity.perLevel * (owned.level - 1) +
    rarity.perStar * owned.stars +
    owned.absorbed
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
  // Un héros de mouvement raccourcit les trajets d'une part de sa force. Un seul arrondi, vers zéro.
  const percent =
    stat === "travelTime"
      ? -Math.trunc(movementHundredths(power, grown) / 100)
      : Math.trunc((power * grown) / 1000);
  return { stat, percent };
}

/** La part de sa force qu'un héros de mouvement retire aux trajets, en centièmes de pour cent. */
function movementHundredths(power: number, grown: number): number {
  return Math.trunc((power * HEROES.movementPercent * grown) / 1000);
}

export function leftDefense(state: PlayerState, slot: HeroSlot): boolean {
  return slot === "defense" && isHeroAway(state, state.heroes.defense);
}

/**
 * La part des héros en place sur les trajets, en centièmes de pour cent (négative) : celle de
 * `heroPercent`, sans arrondir au pour cent entier la force d'un héros de mouvement. La durée
 * d'un trajet la lit, pour que chaque niveau de Courant porteur la raccourcisse (propriétaire,
 * 21/12/2026 : « 2 oui ok validé », ADR 0145) ; l'écran garde le pour cent entier.
 */
export function heroTravelHundredths(state: PlayerState): number {
  let total = 0;
  for (const slot of HERO_SLOTS) {
    const hero = state.heroes[slot];
    const owned = hero === null ? undefined : state.heroes.owned[hero];
    if (hero === null || owned === undefined || leftDefense(state, slot)) continue;
    if (mainStat(HEROES.heroes[hero].role, slot) === "travelTime") {
      const grown = 100 + heroStrengthPercent(state, "travelTime");
      total -= movementHundredths(heroPower(hero, owned), grown);
    }
    const unique = HEROES.heroes[hero].unique;
    if (unique.stat === "travelTime") total += unique.percent * 100;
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
    const unique = HEROES.heroes[hero].unique;
    if (unique.stat === stat) total += unique.percent;
  }
  return total;
}

/** La première place libre qui accepte ce héros, s'il y en a une. */
function freeSlot(heroes: Heroes, hero: HeroId): HeroSlot | null {
  const role = HEROES.heroes[hero].role;
  return HERO_SLOTS.find((slot) => heroes[slot] === null && slotAccepts(role, slot)) ?? null;
}

/**
 * Un héros gagné (coffre ou cellules réunies) : nouveau, il prend une place libre qui lui va ;
 * déjà là, il gagne une étoile ; à cinq étoiles, le doublon devient de l'ambre.
 */
export function gainHero(heroes: Heroes, hero: HeroId, at: number, events: GameEvent[]): Heroes {
  const owned = heroes.owned[hero];
  if (owned === undefined) {
    events.push({ type: "heroGained", at, hero, stars: 0, amber: 0 });
    const gained = {
      ...heroes,
      owned: { ...heroes.owned, [hero]: { level: 1, stars: 0, absorbed: 0 } },
    };
    const slot = freeSlot(gained, hero);
    return slot === null ? gained : { ...gained, [slot]: hero };
  }
  if (owned.stars < HEROES.maxStars) {
    const stars = owned.stars + 1;
    events.push({ type: "heroGained", at, hero, stars, amber: 0 });
    return { ...heroes, owned: { ...heroes.owned, [hero]: { ...owned, stars } } };
  }
  const amber = HEROES.rarities[HEROES.heroes[hero].rarity].duplicateAmber;
  events.push({ type: "heroGained", at, hero, stars: owned.stars, amber });
  return { ...heroes, amber: heroes.amber + amber };
}

/** Les cellules qu'il faut réunir pour former ce héros (ou lui donner une étoile). */
export function heroCellsNeeded(hero: HeroId): number {
  return HEROES.rarities[HEROES.heroes[hero].rarity].cells;
}

/** Des cellules d'un héros : chaque fois qu'il y en a assez, elles forment le héros. */
export function addCells(
  heroes: Heroes,
  hero: HeroId,
  count: number,
  context: { readonly at: number; readonly events: GameEvent[] },
): Heroes {
  const need = heroCellsNeeded(hero);
  let cells = heroes.cells[hero] + count;
  let current = heroes;
  while (cells >= need) {
    cells -= need;
    current = gainHero(current, hero, context.at, context.events);
  }
  return { ...current, cells: { ...current.cells, [hero]: cells } };
}

/** Mettre un héros à une place (il quitte l'autre s'il y était), ou la vider. */
export function assignHero(state: PlayerState, slot: HeroSlot, hero: HeroId | null): Outcome {
  const heroes = state.heroes;
  if (hero === null)
    return { state: { ...state, heroes: { ...heroes, [slot]: null } }, events: [] };
  if (heroes.owned[hero] === undefined) return { error: "noHero" };
  if (!slotAccepts(HEROES.heroes[hero].role, slot)) return { error: "wrongSlot" };
  const other: HeroSlot = slot === "offense" ? "defense" : "offense";
  const freed = heroes[other] === hero ? { ...heroes, [other]: null } : heroes;
  return { state: { ...state, heroes: { ...freed, [slot]: hero } }, events: [] };
}
