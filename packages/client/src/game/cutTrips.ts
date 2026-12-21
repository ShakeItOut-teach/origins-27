/**
 * Les sorties du joueur sur la coupe (ADR 0143) : la récolte, la chasse et l'attaque en cours,
 * chacune vers sa cible, avec où elle en est et son minuteur. Les heures viennent de l'état ; la
 * façon d'avancer est celle des filaments de la goutte (`filamentReach`).
 */
import type { PlayerState } from "@o27/core";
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

interface Timed {
  readonly startedAt: number;
  readonly arrivesAt: number;
  readonly resolveAt: number;
  readonly returnsAt: number;
  readonly cancelled: boolean;
}

/** Annulée ou passé le combat : au retour ; passé l'arrivée : au choc ; sinon, à l'aller. */
function phaseOf(trip: Timed, now: number): MarchPhase {
  if (trip.cancelled || now >= trip.resolveAt) return "back";
  return now >= trip.arrivesAt ? "fight" : "out";
}

function tripOf(
  kind: CutTrip["kind"],
  target: string,
  trip: Timed,
  troops: readonly TroopId[],
  now: number,
): CutTrip {
  const phase = phaseOf(trip, now);
  const reach = filamentReach(
    { ...trip, leavesAt: trip.resolveAt },
    BALANCE.expedition.cancelSpeedup,
    now,
  );
  const until = phase === "out" ? trip.arrivesAt : phase === "back" ? trip.returnsAt : now;
  return { kind, target, phase, reach, leftMs: Math.max(0, until - now), troops, resource: null };
}

/** Les sorties en cours, chacune vers sa cible. */
export function cutTrips(state: PlayerState): CutTrip[] {
  const now = state.now;
  const trips: CutTrip[] = [];
  const { expedition, hunt, raid } = state;
  if (expedition !== null && now < expedition.returnsAt) {
    // Une récolte n'a pas de combat : elle arrive à mi-chemin de son aller-retour.
    const half = expedition.startedAt + (expedition.returnsAt - expedition.startedAt) / 2;
    const timed = { ...expedition, arrivesAt: half, resolveAt: half };
    trips.push({
      ...tripOf("expedition", expedition.place, timed, [], now),
      resource: PLACE_RESOURCE[expedition.kind],
    });
  }
  if (hunt !== null && now < hunt.returnsAt) {
    trips.push(tripOf("hunt", hunt.prey, hunt, marchTroops(hunt.party).slice(0, MARCH_MAX), now));
  }
  if (raid !== null && now < raid.returnsAt) {
    trips.push(tripOf("raid", raid.rival, raid, marchTroops(raid.party).slice(0, MARCH_MAX), now));
  }
  return trips;
}
