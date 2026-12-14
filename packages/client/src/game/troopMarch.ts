/**
 * Les cellules filles en route sur l'océan (ADR 0107, choix 10A, 11A, 13A) : le groupe d'une
 * attaque ou d'une chasse, ce qu'il montre et où il en est. Ce n'est qu'une image : l'issue du
 * combat est déjà calculée par le moteur (ADR 0018).
 */
import { findEvent, findPredator } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { MOVING_MAX, movingThings } from "./livingTroops";
import type { Alive } from "./livingTroops";
import { filamentReach } from "./mapLayout";

/** Au plus trois silhouettes par groupe, une par sorte de cellule fille (charte G-54). */
export const MARCH_MAX = 3;
/** Le temps où les sortes perdues s'effacent, juste après le combat : le jeton `--dur-loss`. */
export const LOSS_FADE_MS = 900;

/** À l'aller ; au choc, sur place ; au retour. */
export type MarchPhase = "out" | "fight" | "back";

interface Cell {
  readonly x: number;
  readonly y: number;
}

interface Trip {
  readonly party: Readonly<Record<TroopId, number>>;
  readonly startedAt: number;
  readonly arrivesAt: number;
  readonly resolveAt: number;
  readonly returnsAt: number;
  readonly cancelled: boolean;
  readonly outcome: {
    readonly won: boolean;
    readonly losses: Readonly<Record<TroopId, number>>;
  } | null;
}

/** Un groupe en route, tel que la carte le montre. */
export interface March {
  readonly kind: "raid" | "hunt";
  /** La case visée. */
  readonly to: Cell;
  /** 0 dans la cellule, 1 sur la cible. */
  readonly reach: number;
  readonly phase: MarchPhase;
  /** Les sortes montrées, les plus nombreuses d'abord ; au retour, celles qui ont survécu. */
  readonly troops: readonly TroopId[];
  /**
   * Parmi les sortes montrées à l'aller, celles perdues au combat, qui s'effacent pendant
   * `LOSS_FADE_MS` : avec les survivantes, jamais plus de `MARCH_MAX` silhouettes.
   */
  readonly lost: readonly TroopId[];
  /** Depuis combien de temps le combat est fini, en millisecondes : l'effacement s'y cale. */
  readonly since: number;
  /** Le butin rapporté : le groupe rentre avec l'hexagone du sucre. */
  readonly loot: boolean;
}

/** Les sortes d'un groupe, de la plus nombreuse à la moins nombreuse (l'ordre du jeu à égalité). */
export function marchTroops(party: Readonly<Record<TroopId, number>>): TroopId[] {
  return TROOP_IDS.filter((id) => party[id] > 0).sort((a, b) => party[b] - party[a]);
}

/** Où en est le trajet, de 0 (dans la cellule) à 1 (sur la cible). */
export function tripReach(trip: Trip, now: number): number {
  return filamentReach(
    { ...trip, leavesAt: trip.resolveAt },
    BALANCE.expedition.cancelSpeedup,
    now,
  );
}

function phaseOf(trip: Trip, now: number): MarchPhase {
  if (trip.cancelled || now >= trip.resolveAt) return "back";
  return now >= trip.arrivesAt ? "fight" : "out";
}

/** Ce que montre un groupe : ses sortes, puis, après le combat, ses survivantes et ses pertes. */
function marchOf(kind: March["kind"], trip: Trip, to: Cell, now: number): March {
  const sent = marchTroops(trip.party).slice(0, MARCH_MAX);
  const phase = phaseOf(trip, now);
  const outcome = trip.outcome;
  if (phase !== "back" || outcome === null) {
    const reach = tripReach(trip, now);
    return { kind, to, reach, phase, troops: sent, lost: [], since: 0, loot: false };
  }
  // Les survivantes et les pertes se prennent parmi les sortes montrées à l'aller.
  const alive = (id: TroopId): boolean => trip.party[id] > outcome.losses[id];
  const survivors = sent.filter(alive);
  const since = Math.max(0, now - trip.resolveAt);
  return {
    kind,
    to,
    reach: tripReach(trip, now),
    phase,
    troops: survivors,
    lost: since < LOSS_FADE_MS ? sent.filter((id) => !alive(id)) : [],
    since,
    loot: outcome.won && survivors.length > 0,
  };
}

/**
 * Les groupes du joueur en route : l'attaque d'un rival qu'on voit sur la carte, et la chasse
 * d'un prédateur ou du Léviathan d'un événement. La récolte n'emmène pas de cellules filles.
 */
export function playerMarches(state: PlayerState, reachable: ReadonlyMap<string, Rival>): March[] {
  const { raid, hunt } = state;
  const marches: March[] = [];
  const raided = raid === null ? undefined : reachable.get(raid.rival);
  if (raid !== null && raided !== undefined) {
    marches.push(marchOf("raid", raid, raided, state.now));
  }
  const hunted =
    hunt === null
      ? null
      : (findPredator(state.worldSeed, hunt.prey, hunt.startedAt) ??
        findEvent(state.worldSeed, hunt.prey, hunt.startedAt));
  if (hunt !== null && hunted !== null) {
    marches.push(marchOf("hunt", hunt, hunted, state.now));
  }
  return marches;
}

/**
 * Comment bouge chaque silhouette des groupes en route, dans le budget du téléphone (charte G-54) :
 * au plus 12 choses qui bougent. Le groupe qui pousse au choc et chaque sorte qui s'efface comptent
 * pour une ; puis chaque silhouette nage, ou bat seulement, ou se tient, selon ce qui reste.
 * La clé : `raid:hunter`, `hunt:armored`…
 */
export function marchMotion(marches: readonly March[]): Map<string, Alive> {
  const motion = new Map<string, Alive>();
  let used = marches.reduce(
    (sum, march) => sum + (march.phase === "fight" ? 1 : 0) + march.lost.length,
    0,
  );
  for (const march of marches) {
    for (const id of march.troops) {
      const swim = movingThings(id, "swim");
      const calm = movingThings(id, "calm");
      const alive: Alive =
        used + swim <= MOVING_MAX ? "swim" : used + calm <= MOVING_MAX ? "calm" : "still";
      used += movingThings(id, alive);
      motion.set(`${march.kind}:${id}`, alive);
    }
  }
  return motion;
}

/**
 * La part de la carte visible (son petit côté) où le groupe ne se dessine pas autour de la
 * cellule du joueur : son médaillon la cacherait, au départ et au retour (la cellule n'est
 * jamais cachée). Sur un téléphone, c'est le rayon du médaillon et celui de la cellule.
 */
export const HOME_CLEAR = 0.18;
/**
 * Le groupe se tient toujours à cette part de la carte avant sa cible, à l'aller, au choc et au
 * retour : le joueur doit pouvoir toucher la proie, que le médaillon ne cache donc pas.
 */
export const CLASH_BACK = 0.18;

/** Où est le groupe, en cases, et vers où il va ; `null` s'il cacherait la cellule du joueur. */
export function marchSpot(
  march: March,
  home: Cell,
  span: number,
): { readonly x: number; readonly y: number; readonly ux: number; readonly uy: number } | null {
  const dx = march.to.x - home.x;
  const dy = march.to.y - home.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;
  // La distance à la cellule, en part du petit côté de la carte visible.
  const along = Math.min(length * march.reach, length - CLASH_BACK * span) / span;
  if (along < HOME_CLEAR) return null;
  const share = (along * span) / length;
  return { x: home.x + dx * share, y: home.y + dy * share, ux: dx / length, uy: dy / length };
}
