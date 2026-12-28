/**
 * Le robot pillard : qui il pille, et l'armée que son butin lui permet de nourrir.
 */
import {
  anoxiaProof,
  combatLossPercent,
  crisisOf,
  foePower,
  isAlly,
  partyOf,
  partyPower,
  playerAnoxia,
  productionRate,
  raidOffer,
  reachableRivals,
  reserveRoom,
  troopCarry,
  troopShown,
  MICRO,
  seasonDay,
  winChance,
  groupsOut,
} from "@o27/core";
import { attackToAvenge, essencesOpen, paidToday } from "@o27/core/hero-page";
import type { Party, PlayerState } from "@o27/core";
import { BALANCE, FIGHT_ESSENCES, TROOP_IDS } from "@o27/data";
import type { PreyKind, TroopId } from "@o27/data";
import { RAIDER_RAIDS_PER_DAY } from "./genes";
import { isOpenTarget } from "./groups";

/** Chances qu'il exige avant d'attaquer, en pourcentage. */
export const SURE_PERCENT = 60;
/**
 * Force et place qu'il emmène, en pourcentage de la garde estimée et du butin espéré. La marge
 * couvre l'organisme moyen, pas le défensif bien gardé : sans espionner, il prend ce risque.
 */
export const MARGIN_PERCENT = 130;
/**
 * Part de la production qu'il consacre à nourrir son armée, en pourcentage : celle du robot de
 * référence des petits déplacements (environ six heures de production nette par traversée).
 */
export const UPKEEP_PERCENT = 85;
const DAY_SECONDS = 86_400;
const HOUR_MS = 3_600_000;

/** Un pillage prévu : la cible, et le groupe qu'il y envoie. */
export interface RaidPlan {
  readonly id: string;
  readonly party: Party;
}

/**
 * Le groupe qu'un pillard avisé envoie : juste assez de force pour l'emporter sur la garde qu'il
 * estime, puis juste assez de place pour rapporter le butin. Le reste garde la maison, et ne
 * risque rien.
 */
export function raidParty(state: PlayerState, kind: PreyKind, guard: number, load: number): Party {
  const party = partyOf();
  const forceOf = (id: TroopId): number => partyPower(partyOf({ [id]: 1 }), kind);
  const carryOf = (id: TroopId): number =>
    BALANCE.troops[id].carry * BALANCE.rivals.raid.carryPerCell;
  let force = Math.ceil((guard * MARGIN_PERCENT) / 100);
  for (const id of [...TROOP_IDS].sort((one, other) => forceOf(other) - forceOf(one))) {
    if (force <= 0) break;
    const count = Math.min(state.troops[id], Math.ceil(force / Math.max(1, forceOf(id))));
    party[id] += count;
    force -= count * forceOf(id);
  }
  let room = Math.ceil((load * MARGIN_PERCENT) / 100);
  for (const id of TROOP_IDS) room -= party[id] * carryOf(id);
  // Pour porter, il prend d'abord les cellules qui portent le plus pour ce qu'elles coûtent.
  const cheapCarry = (id: TroopId): number => carryOf(id) / troopWorth(id);
  for (const id of [...TROOP_IDS].sort((one, other) => cheapCarry(other) - cheapCarry(one))) {
    if (room <= 0) break;
    const count = Math.min(state.troops[id] - party[id], Math.ceil(room / carryOf(id)));
    party[id] += count;
    room -= count * carryOf(id);
  }
  return party;
}

/** Ce qu'une cellule a coûté, en unités de sucre (une brique en vaut deux, une protéine quatre). */
function troopWorth(id: TroopId): number {
  const troop = BALANCE.troops[id];
  return troop.cost.sugar + 2 * troop.cost.bricks + 4 * troop.proteins;
}

/**
 * Ce que le pillard s'attend à perdre s'il gagne contre la garde qu'il estime : la part du
 * groupe que le combat emporte, au prix de ses cellules.
 */
export function lossCost(party: Party, kind: PreyKind, guard: number): number {
  const percent = combatLossPercent(
    BALANCE.rivals.combat.attackerLossPercent,
    partyPower(party, kind),
    guard,
  );
  let worth = 0;
  for (const id of TROOP_IDS) worth += party[id] * troopWorth(id);
  return Math.floor((worth * percent) / 100);
}

/** Une cible possible : ce qu'elle rapporterait, et ce que le combat coûterait en cellules. */
export interface RaidCandidate {
  readonly plan: RaidPlan;
  readonly loot: number;
  readonly cost: number;
  readonly essences?: number;
}

/**
 * Le choix avisé : la cible au meilleur gain (butin moins pertes), pas au plus gros butin. Si
 * aucune ne rapporte plus qu'elle ne coûte, il ne pille pas.
 */
export function bestRaid(candidates: readonly RaidCandidate[]): RaidPlan | null {
  const paying = candidates
    .map(({ plan, loot, cost, essences = 0 }) => ({ plan, gain: loot - cost, essences }))
    .filter(({ gain }) => gain > 0)
    .sort((one, other) => other.essences - one.essences || other.gain - one.gain);
  return paying[0]?.plan ?? null;
}

export function essencesFrom(state: PlayerState, rival: string, now: number): number {
  if (!essencesOpen(state)) return 0;
  const { revenge, newFoe } = FIGHT_ESSENCES.gains;
  const due = attackToAvenge(state, rival, false, now) !== null;
  const fresh = !state.beatenRivals.includes(rival);
  return (
    (due && paidToday(state, "revenge", now) < revenge.perDay ? revenge.essences : 0) +
    (fresh && paidToday(state, "newFoe", now) < newFoe.perDay ? newFoe.essences : 0)
  );
}

/**
 * Le rival qu'un joueur avisé choisit de piller. Parmi ceux qu'il pense battre, il vise le
 * meilleur gain : le butin moins les cellules que le combat lui coûtera. Sans espionnage, il ne
 * connaît pas leur caractère (ADR 0073) : il les estime comme un organisme moyen, et peut donc
 * tomber sur un défensif mieux gardé que prévu. Celui qui l'a battu une fois, il ne l'attaque plus.
 */
export function raidTarget(
  state: PlayerState,
  now: number,
  lostTo: ReadonlySet<string>,
): RaidPlan | null {
  const candidates: RaidCandidate[] = [];
  for (const rival of reachableRivals(state).slice(0, 20)) {
    if (isAlly(state, rival) || lostTo.has(rival.id)) continue;
    if (!isOpenTarget(state, rival.id, now)) continue;
    // L'opportuniste est l'organisme moyen : c'est ce que le joueur suppose sans l'espionner.
    const offer = raidOffer(state, { ...rival, character: "opportunist" }, now);
    const guard = foePower(state, offer.guard);
    const chance = winChance(state.troops, rival.kind, guard);
    if (chance < SURE_PERCENT) continue;
    const loot = offer.sugar + 2 * offer.bricks + 4 * offer.proteins;
    const party = raidParty(state, rival.kind, guard, loot);
    const cost = lossCost(party, rival.kind, guard);
    const essences = essencesFrom(state, rival.id, now);
    candidates.push({ plan: { id: rival.id, party }, loot, cost, essences });
  }
  return bestRaid(candidates);
}

export function leanSugarRate(state: PlayerState): number {
  const rate = productionRate(state, "sugar");
  const spared =
    state.tier < BALANCE.events.tier || anoxiaProof(state) || playerAnoxia(state) !== null;
  const airless = spared ? 0 : BALANCE.events.anoxia.productionPercent;
  const crisis = crisisOf(state);
  const coming = crisis === null || crisis.phase === "done" ? 0 : Math.min(0, crisis.percent);
  return Math.floor((rate * (100 + Math.min(airless, coming))) / 100);
}

export function upkeepBudget(state: PlayerState): number {
  const usual = Math.floor((productionRate(state, "sugar") * UPKEEP_PERCENT) / 100);
  const lootPerDay = (state.counters.lootTaken * 1000) / Math.max(1, seasonDay(state, state.now));
  const reserve = state.resources.sugar / 1000;
  const loot = Math.floor(Math.min(lootPerDay, reserve) / DAY_SECONDS);
  const tank = Math.floor(state.resources.sugar / (BALANCE.events.anoxia.hours * HOUR_MS));
  return Math.min(usual + loot, leanSugarRate(state) + tank);
}

/** La Porteuse : la cellule fille faite pour rapporter le butin. */
export const PORTER: TroopId = "carrier";

/**
 * Combien de Porteuses il lui manque : de quoi rapporter le plus gros butin à sa portée que sa
 * réserve peut garder, avec sa marge, moins la charge de celles qu'il a déjà (dehors comprises).
 */
export function portersMissing(state: PlayerState, now: number): number {
  const room = reserveRoom(state);
  const kept = (amount: number, free: number): number => Math.min(amount, Math.floor(free / MICRO));
  let most = 0;
  for (const rival of reachableRivals(state).slice(0, 20)) {
    if (isAlly(state, rival)) continue;
    const offer = raidOffer(state, { ...rival, character: "opportunist" }, now);
    const weight =
      kept(offer.sugar, room.sugar) +
      2 * kept(offer.bricks, room.bricks) +
      BALANCE.rivals.raid.proteinWeight * kept(offer.proteins, room.proteins);
    most = Math.max(most, weight);
  }
  const each = Math.max(1, Math.floor(troopCarry(state, PORTER) / MICRO));
  let have = state.troops[PORTER];
  for (const sortie of groupsOut(state)) have += sortie.party[PORTER];
  return Math.max(0, Math.ceil((most * MARGIN_PERCENT) / 100 / each) - have);
}

/**
 * La sorte que le robot fait naître, et combien au plus : les Porteuses qui manquent au grand
 * pilleur (six attaques par jour) une fois ouvertes ; sinon `usual`, sans autre plafond.
 */
export function trainChoice(
  state: PlayerState,
  profile: { readonly raidsPerDay: number },
  now: number,
  usual: TroopId,
): { readonly troop: TroopId; readonly most: number } {
  const raider = profile.raidsPerDay >= RAIDER_RAIDS_PER_DAY && troopShown(state, PORTER);
  const porters = raider ? portersMissing(state, now) : 0;
  return porters > 0 ? { troop: PORTER, most: porters } : { troop: usual, most: Infinity };
}
