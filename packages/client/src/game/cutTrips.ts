/**
 * Les sorties du joueur sur la coupe (ADR 0143) : la récolte, la chasse et l'attaque en cours,
 * chacune vers sa cible, avec où elle en est et son minuteur. Les heures viennent de l'état ; la
 * façon d'avancer est celle des filaments de la goutte (`filamentReach`).
 */
import { sortieArrival, sortieView } from "@o27/core";
import type { PlayerState, Sortie, SortiePhase } from "@o27/core";
import { BALANCE, PLACE_RESOURCE, TROOP_IDS } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { filamentReach } from "./mapLayout";

/** Au plus trois silhouettes par groupe, une par sorte de cellule fille (charte G-54). */
export const MARCH_MAX = 3;

/** À l'aller ; au choc, sur place ; au retour. */
export type MarchPhase = "out" | "fight" | "back";

/** Les sortes d'un groupe, de la plus nombreuse à la moins nombreuse (l'ordre du jeu à égalité). */
export function marchTroops(party: Readonly<Record<TroopId, number>>): TroopId[] {
  return TROOP_IDS.filter((id) => party[id] > 0).sort((a, b) => party[b] - party[a]);
}

export interface CutTrip {
  readonly kind: "expedition" | "hunt" | "raid";
  /** La cible visée. */
  readonly target: string;
  /** À l'aller, au combat, au retour. */
  readonly phase: MarchPhase;
  /** 0 dans la cellule, 1 sur la cible. */
  readonly reach: number;
  /** Le temps avant l'arrivée (aller) ou le retour ; 0 au combat. */
  readonly leftMs: number;
  /** Les sortes qui marchent, les plus nombreuses d'abord ; aucune pour une récolte. */
  readonly troops: readonly TroopId[];
  /** Ce que rapporte une récolte ; `null` pour un combat. */
  readonly resource: ResourceId | null;
}

export const MARCH_PHASES: Readonly<Record<SortiePhase, MarchPhase>> = {
  going: "out",
  fighting: "fight",
  waiting: "fight",
  returning: "back",
};

function tripOf(sortie: Sortie, now: number): CutTrip {
  const view = sortieView(sortie, now);
  const phase = MARCH_PHASES[view.phase];
  const arrivesAt = sortieArrival(sortie);
  const leavesAt = view.phase === "waiting" ? now : (view.resolveAt ?? arrivesAt);
  const until = phase === "out" ? arrivesAt : phase === "back" ? view.returnsAt : now;
  return {
    kind: view.type,
    target: view.target,
    phase,
    reach: filamentReach({ ...sortie, arrivesAt, leavesAt }, BALANCE.expedition.cancelSpeedup, now),
    leftMs: Math.max(0, until - now),
    troops: view.party === null ? [] : marchTroops(view.party).slice(0, MARCH_MAX),
    resource: sortie.type === "expedition" ? PLACE_RESOURCE[sortie.kind] : null,
  };
}

export function cutTrips(state: PlayerState): CutTrip[] {
  return state.sorties
    .map((sortie) => tripOf(sortie, state.now))
    .filter((trip) => trip.phase !== "back" || trip.leftMs > 0);
}
