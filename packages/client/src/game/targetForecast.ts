/**
 * La prévision de la fiche d'une cible (ADR 0143) : ce que l'on sait de la garde à battre, et le
 * groupe qui suffit. Aucun calcul de combat ici : la force d'un groupe, la garde et qui l'emporte
 * viennent des fonctions de `core` (huntForce, forceAgainst, foePower, guardEstimate, huntWins,
 * raidWins), les mêmes que le moteur ; contre un organisme simulé, ses branches comprises.
 * Contre le monde, la garde est exacte (« Juste assez ») ; contre un rival non espionné, une
 * fourchette (« Assez au pire ») ; contre un autre joueur, rien sans espionnage, et avec, la
 * défense de son rapport, un repère et jamais une garde exacte (décision du propriétaire du
 * 18/12/2026 : la garde exacte contre les organismes simulés seulement, T1-18).
 */
import {
  foePower,
  forceAgainst,
  guardEstimate,
  huntForce,
  huntWins,
  partyOf,
  predatorOffer,
  preyOffer,
  raidOffer,
  raidWins,
  spiedLevel,
  spyReveal,
} from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { PreyKind, TroopId } from "@o27/data";
import type { CutTarget } from "./cutTargets";

type Party = Readonly<Record<TroopId, number>>;

/** Ce que l'écran sait de la garde à battre. */
export type Guard =
  | { readonly known: "exact"; readonly value: number }
  | { readonly known: "range"; readonly low: number; readonly high: number }
  /**
   * La défense d'un autre joueur vue par l'espion : un repère, pas une garde. Le duel compte
   * l'attaque contre ses branches, sa défense contre celles de l'attaquant et ses renforts
   * arrivés à temps (resolveDuel), que le rapport ne voit pas ; et sa partie a bougé depuis.
   */
  | { readonly known: "report"; readonly value: number }
  | { readonly known: "none" };

export interface Fight {
  /** La force d'un groupe contre cette cible, sans la bulle attrapée au combat. */
  readonly force: (party: Party) => number;
  readonly guard: Guard;
  /** Qui l'emporte, à cette force contre cette garde : la règle du moteur (à égalité, la garde). */
  readonly wins: (force: number, guard: number) => boolean;
  /**
   * La bulle (ancien jeu) : attrapée pendant le combat, un geste d'adresse et non de hasard, elle
   * fait frapper plus fort ; son gain, et la force du groupe qui l'attrape (fonctions de `core`).
   */
  readonly bubble: { readonly percent: number; readonly force: (party: Party) => number };
}

export type Verdict = "win" | "lose" | "maybe" | "unknown";

/** Une chasse : la force du groupe contre cette sorte, la garde exacte de la bête. */
export function huntFight(state: PlayerState, kind: PreyKind, power: number): Fight {
  return {
    force: (party) => huntForce(party, kind, false),
    guard: exact(foePower(state, power)),
    wins: huntWins,
    bubble: {
      percent: BALANCE.hunt.strikeAttackPercent,
      force: (party) => huntForce(party, kind, true),
    },
  };
}

/**
 * Une attaque : contre un autre joueur, la défense de son rapport d'espionnage (rien sinon), les
 * bonus d'attaque ajoutés à l'attaque ; contre un rival simulé, sa garde exacte s'il est espionné, sa
 * fourchette sinon.
 */
export function rivalFight(state: PlayerState, rival: Rival): Fight {
  const force = (struck: boolean) => (party: Party) => forceAgainst(state, rival, party, struck);
  const bubble = { percent: RAID_BUBBLE, force: force(true) };
  if (rival.human) {
    const intel = state.intel[rival.id];
    return {
      force: force(false),
      guard:
        intel !== undefined && intel.defense > 0
          ? { known: "report", value: intel.defense }
          : { known: "none" },
      wins: raidWins,
      bubble,
    };
  }
  const guard = raidOffer(state, rival, state.now).guard;
  const spied = spyReveal(spiedLevel(state, rival.id)).power;
  const range = guardEstimate(guard);
  return {
    force: force(false),
    wins: raidWins,
    bubble,
    guard: spied
      ? exact(foePower(state, guard))
      : { known: "range", low: foePower(state, range.low), high: foePower(state, range.high) },
  };
}

/** Le combat qu'on prépare contre cette cible ; `null` pour une récolte ou un allié. */
export function fightOf(state: PlayerState, target: CutTarget): Fight | null {
  if (target.side === "ally") return null;
  if (target.kind === "prey") {
    return huntFight(state, target.prey.kind, preyOffer(target.prey, state).power);
  }
  if (target.kind === "predator") {
    const power = predatorOffer(state, target.predator, state.now).power;
    return huntFight(state, target.predator.kind, power);
  }
  return target.kind === "rival" ? rivalFight(state, target.rival) : null;
}

const exact = (value: number): Guard => ({ known: "exact", value });
const RAID_BUBBLE = BALANCE.rivals.raid.strikeAttackPercent;

/** Le verdict si l'on attrape la bulle pendant le combat. */
export function bubbleVerdict(fight: Fight, party: Party): Verdict {
  return verdictOf({ ...fight, force: fight.bubble.force }, party);
}

/**
 * La garde à dépasser pour gagner à coup sûr ; `null` si on ne la connaît pas, ou si l'on n'a que
 * le rapport d'un espion (rien n'est sûr contre un autre joueur).
 */
export function worstGuard(guard: Guard): number | null {
  if (guard.known === "exact") return guard.value;
  return guard.known === "range" ? guard.high : null;
}

/** Le chiffre de la garde dans la barre : la garde au pire, ou la défense du rapport. */
export function shownGuard(guard: Guard): number | null {
  return guard.known === "report" ? guard.value : worstGuard(guard);
}

/** Il faut être strictement plus fort : à égalité, la garde tient (la règle du moteur). */
export function verdictOf(fight: Fight, party: Party): Verdict {
  const force = fight.force(party);
  const guard = fight.guard;
  if (guard.known === "none") return "unknown";
  // Contre un autre joueur, jamais de vainqueur annoncé : la marge au rapport seulement.
  if (guard.known === "report") return "maybe";
  if (guard.known === "exact") return fight.wins(force, guard.value) ? "win" : "lose";
  if (fight.wins(force, guard.high)) return "win";
  return fight.wins(force, guard.low) ? "maybe" : "lose";
}

/** La force d'une seule cellule de chaque sorte, mesurée par la fonction du combat. */
function unitForces(fight: Fight): Map<TroopId, number> {
  const units = new Map<TroopId, number>();
  for (const id of TROOP_IDS) units.set(id, fight.force(partyOf({ [id]: 1 })));
  return units;
}

/**
 * Le plus petit groupe qui passe la garde au pire, les cellules les plus fortes d'abord ; `null`
 * si la garde est inconnue ou si toutes les cellules ne suffisent pas.
 */
export function justEnough(fight: Fight, troops: Party): Party | null {
  const guard = worstGuard(fight.guard);
  if (guard === null) return null;
  const units = unitForces(fight);
  const order = TROOP_IDS.filter((id) => (units.get(id) ?? 0) > 0 && troops[id] > 0).sort(
    (a, b) => (units.get(b) ?? 0) - (units.get(a) ?? 0),
  );
  const party = partyOf();
  for (const id of order) {
    if (fight.wins(fight.force(party), guard)) break;
    party[id] = smallestCount(fight, party, id, troops[id], guard);
  }
  if (!fight.wins(fight.force(party), guard)) return null;
  // On rend ce qui était de trop, en commençant par les dernières prises.
  for (const id of [...order].reverse()) {
    party[id] = smallestCount(fight, party, id, party[id], guard);
  }
  return party;
}

/** Le moins de cellules de cette sorte (au plus `max`) pour passer la garde, les autres fixées. */
function smallestCount(
  fight: Fight,
  party: Record<TroopId, number>,
  id: TroopId,
  max: number,
  guard: number,
): number {
  const wins = (count: number): boolean =>
    fight.wins(fight.force({ ...party, [id]: count }), guard);
  if (!wins(max)) return max;
  let low = 0;
  let high = max;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (wins(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}

export interface Shortfall {
  /** L'attaque qui manque pour passer la garde au pire. */
  readonly need: number;
  /** La façon la plus courte de l'ajouter : une seule sorte ; `null` si l'armée ne suffit pas. */
  readonly add: { readonly troop: TroopId; readonly count: number } | null;
}

/** Ce qui manque au groupe pour gagner à coup sûr ; `null` s'il gagne, ou si la garde est inconnue. */
export function shortfall(fight: Fight, party: Party, troops: Party): Shortfall | null {
  const guard = worstGuard(fight.guard);
  if (guard === null) return null;
  const force = fight.force(party);
  if (fight.wins(force, guard)) return null;
  let add: Shortfall["add"] = null;
  for (const id of TROOP_IDS) {
    const free = troops[id] - party[id];
    if (free <= 0) continue;
    const total = smallestCount(fight, { ...party }, id, party[id] + free, guard);
    if (!fight.wins(fight.force({ ...party, [id]: total }), guard)) continue;
    const count = total - party[id];
    if (add === null || count < add.count) add = { troop: id, count };
  }
  return { need: guard - force + 1, add };
}

export interface Gauge {
  readonly fill: number;
  readonly low: number;
  readonly high: number;
}

const GAUGE_ROOM = 1.04;

export function gaugeOf(fight: Fight, party: Party, troops: Party): Gauge | null {
  const { guard } = fight;
  if (guard.known === "none") return null;
  const [low, high] =
    guard.known === "range" ? [guard.low, guard.high] : [guard.value, guard.value];
  const full = Math.max(1, fight.force(troops), high) * GAUGE_ROOM;
  return { fill: fight.force(party) / full, low: low / full, high: high / full };
}

export const guardFound = (guard: Guard): boolean => worstGuard(guard) !== null;

const SAMPLE = 100;

export function counterOf(fight: Fight, kind: PreyKind, troop: TroopId): number | null {
  if (STRONG_AGAINST[troop] !== kind) return null;
  const sample = fight.force(partyOf({ [troop]: SAMPLE }));
  const percent = Math.round((sample * 100) / (SAMPLE * BALANCE.troops[troop].power));
  return percent > 100 ? percent : null;
}

/** Le mot court du tableau : ce que donnerait toute l'armée, ou ce qu'est la cible. */
export type TableVerdict = Verdict | "harvest" | "ally" | "resting";

export function tableVerdict(state: PlayerState, target: CutTarget): TableVerdict {
  if (target.side === "ally") return "ally";
  if (target.restingMs > 0) return "resting";
  const fight = fightOf(state, target);
  return fight === null ? "harvest" : verdictOf(fight, state.troops);
}

/** La garde au pire (ou celle du rapport), pour trier le tableau ; une récolte ou une garde inconnue passent après. */
export function tableGuard(state: PlayerState, target: CutTarget): number {
  const fight = fightOf(state, target);
  const guard = fight === null ? null : shownGuard(fight.guard);
  return guard ?? Number.MAX_SAFE_INTEGER;
}

/** Le tableau trié par garde, la plus faible d'abord : la garde de chaque ligne calculée une fois (F-16). */
export function byGuard(state: PlayerState, rows: readonly CutTarget[]): CutTarget[] {
  return rows
    .map((target) => ({ target, guard: tableGuard(state, target) }))
    .sort((a, b) => a.guard - b.guard)
    .map((entry) => entry.target);
}
