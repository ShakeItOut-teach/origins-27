/**
 * Le butin d'une attaque contre un organisme : ce qu'un groupe peut porter, et son retour à la
 * maison avec ce qu'il a pris.
 */
import { BALANCE, PLACE_RESOURCE, TROOP_IDS } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { BOOST_MS } from "./boost";
import { foeMark } from "./crowd";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import { pathWonLoot } from "./paths";
import { capacity, modifierPercent } from "./stats";
import { ledBy } from "./sortie-hero";
import { removeSortie, sortiesOf } from "./sorties";
import { MICRO } from "./types";
import { orderTier } from "./unlock";
import type { PlayerState, Raid, Step } from "./types";

export interface Loot {
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
}

/** La place libre d'une réserve, ressource par ressource : jamais moins que rien. */
export function reserveRoom(state: PlayerState): Loot {
  const free = (id: keyof Loot): number => Math.max(0, capacity(state, id) - state.resources[id]);
  return { sugar: free("sugar"), bricks: free("bricks"), proteins: free("proteins") };
}

export function duelRoom(state: PlayerState): Loot {
  const room = reserveRoom(state);
  const coming = sortiesOf(state, "raid").filter(
    (raid) => raid.versus !== undefined && raid.outcome?.won === true,
  );
  const left = (id: keyof Loot): number =>
    Math.max(0, room[id] - coming.reduce((sum, raid) => sum + raid[id], 0));
  return { sugar: left("sugar"), bricks: left("bricks"), proteins: left("proteins") };
}

export function onTheWay(state: PlayerState, resource: ResourceId): number {
  return sortiesOf(state, "expedition")
    .filter((trip) => !trip.cancelled && PLACE_RESOURCE[trip.kind] === resource)
    .reduce((sum, trip) => sum + trip.loot, 0);
}

export function harvestRoom(state: PlayerState, resource: ResourceId): number {
  return Math.max(0, duelRoom(state)[resource] - onTheWay(state, resource));
}

/**
 * Ce qu'un groupe emporte : tout ce qu'il peut porter. Une brique pèse deux sucres. Le sucre
 * et les briques se partagent la charge ; les protéines ne se chargent qu'en dernier, s'il
 * reste de la place. Avec `room`, le groupe ne charge que ce que sa réserve peut garder : la
 * charge que le sucre et les briques ne prennent pas part aux protéines (ADR 0124).
 */
export function loadLoot(carry: number, available: Loot, room?: Loot): Loot {
  const raid = BALANCE.rivals.raid;
  const fits = (id: keyof Loot): number =>
    room === undefined ? available[id] : Math.min(available[id], Math.max(0, room[id]));
  const offered = { sugar: fits("sugar"), bricks: fits("bricks"), proteins: fits("proteins") };
  const weight = offered.sugar + 2 * offered.bricks;
  const share = (amount: number): number =>
    weight <= carry ? amount : Math.floor((amount * carry) / weight);
  const sugar = share(offered.sugar);
  const bricks = share(offered.bricks);
  const left = Math.max(0, carry - sugar - 2 * bricks);
  return {
    sugar,
    bricks,
    proteins: Math.min(offered.proteins, Math.floor(left / raid.proteinWeight)),
  };
}

/**
 * Ce que portent les survivantes d'un groupe (`party` moins `losses`), en millionièmes de sucre
 * (une brique pèse deux sucres) : la charge de chaque sorte, fois la charge d'une cellule, avec
 * les bonus de charge du joueur. La même règle pour piller un organisme et pour un duel.
 */
export function partyCarry(state: PlayerState, party: Party, losses: Party = partyOf()): number {
  let load = 0;
  for (const id of TROOP_IDS) load += (party[id] - losses[id]) * BALANCE.troops[id].carry;
  return Math.floor(
    (load * BALANCE.rivals.raid.carryPerCell * MICRO * (100 + modifierPercent(state, "carry"))) /
      100,
  );
}

/** Ce que porte une seule cellule fille de cette sorte, en millionièmes : celle de sa fiche. */
export function troopCarry(state: PlayerState, troop: TroopId): number {
  return partyCarry(state, partyOf({ [troop]: 1 }));
}

/**
 * Le premier pillage réussi contre un nouvel ennemi rapporte une accélération (ADR 0080), une
 * fois l'accélérateur ouvert : avant, rien n'est gagné ni noté, l'ennemi reste nouveau.
 */
function isNewFoe(state: PlayerState, raid: Raid, won: boolean): boolean {
  return (
    won &&
    !raid.cancelled &&
    orderTier("useBoost") <= state.tier &&
    !state.beatenRivals.includes(raidMark(state, raid))
  );
}

const raidMark = (state: PlayerState, raid: Raid): string =>
  raid.foe ?? foeMark(state, raid.rival, raid.versus !== undefined);

function raidStory({ outcome, versus, leader, avenges, friend, foe }: Raid) {
  return {
    ...(outcome?.battle === undefined ? {} : { battle: outcome.battle }),
    ...(versus === undefined ? {} : { versus: true as const }),
    ...(leader === undefined ? {} : { leader }),
    ...(avenges === undefined ? {} : { avenges }),
    ...(friend === undefined ? {} : { friend }),
    ...(foe === undefined ? {} : { foe }),
  };
}

/** Le groupe d'attaque est rentré : survivantes à la maison, butin dans la réserve. */
export function raidBack(
  state: PlayerState,
  raid: Raid,
  room: Readonly<Record<"sugar" | "bricks" | "proteins", number>>,
): Step {
  const won = raid.outcome?.won === true;
  const losses = raid.outcome?.losses ?? partyOf();
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] += raid.party[id] - losses[id];

  // Chaque survivante porte une charge limitée ; une brique pèse deux sucres.
  const carry = partyCarry(ledBy(state, raid), raid.party, losses);
  // Gagnée, l'attaque prend à un rival simulé ce qu'il offrait, plus le bonus des branches (le
  // Grand prédateur) ; la place en réserve puis la charge des survivantes le bornent (ADR 0124).
  // Un duel a pris son butin à l'espèce humaine pendant le combat : sans bonus (ADR 0129), il ne
  // le recharge pas au retour, et ce que la réserve, remplie entre-temps, ne garde pas est perdu
  // et compté.
  const grown = (amount: number): number =>
    raid.versus === undefined ? pathWonLoot(state, amount) : amount;
  const taken = won
    ? loadLoot(
        carry,
        {
          sugar: grown(raid.sugar),
          bricks: grown(raid.bricks),
          proteins: grown(raid.proteins),
        },
        raid.versus === undefined ? room : undefined,
      )
    : { sugar: 0, bricks: 0, proteins: 0 };
  const gained = {
    sugar: Math.min(Math.max(0, room.sugar), taken.sugar),
    bricks: Math.min(Math.max(0, room.bricks), taken.bricks),
    proteins: Math.min(Math.max(0, room.proteins), taken.proteins),
  };
  const newFoe = isNewFoe(state, raid, won);
  const boosts = newFoe ? BALANCE.rivals.raid.newFoeBoosts : 0;
  const lost =
    taken.sugar -
    gained.sugar +
    (taken.bricks - gained.bricks) +
    (taken.proteins - gained.proteins);

  return {
    state: {
      ...removeSortie(state, raid),
      troops,
      boostMs: state.boostMs + boosts * BOOST_MS,
      beatenRivals: newFoe
        ? [...state.beatenRivals, raidMark(state, raid)].sort()
        : state.beatenRivals,
      resources: {
        sugar: state.resources.sugar + gained.sugar,
        bricks: state.resources.bricks + gained.bricks,
        proteins: state.resources.proteins + gained.proteins,
      },
      // Un combat mené jusqu'au bout compte, gagné ou perdu.
      counters: raid.cancelled
        ? state.counters
        : {
            ...state.counters,
            rivalFights: state.counters.rivalFights + 1,
            lootTaken:
              state.counters.lootTaken +
              Math.floor((gained.sugar + gained.bricks + gained.proteins) / MICRO),
          },
      placeReadyAt: won
        ? { ...state.placeReadyAt, [raid.rival]: raid.returnsAt + raid.restMs }
        : state.placeReadyAt,
    },
    events: [
      {
        type: "raidReturned",
        at: raid.returnsAt,
        rival: raid.rival,
        won,
        gained,
        lost,
        losses: partySize(losses),
        boosts,
        cancelled: raid.cancelled,
        ...raidStory(raid),
        ...(newFoe ? { newFoe } : {}),
      },
      ...(boosts > 0 ? [{ type: "boostGained" as const, at: raid.returnsAt, count: boosts }] : []),
    ],
  };
}
