/**
 * Les protections du joueur contre les attaques des organismes simulés : nouveau joueur, nuit,
 * mode absent, bouclier, et l'heure de la prochaine attaque.
 */
import { BALANCE, elementTier } from "@o27/data";
import { warningMinutes } from "./paths";
import { createRng } from "./rng";
import type { PlayerState } from "./types";

const HOUR_MS = 3_600_000;

/** Délai avant la prochaine attaque subie, tiré d'après la graine du joueur et l'instant. */
export function nextDelay(state: PlayerState, at: number): number {
  const { minHours, maxHours } = BALANCE.rivals.incoming;
  const rng = createRng((state.seed ^ Math.imul(Math.floor(at / 1000), 0x9e3779b1)) >>> 0);
  rng.next();
  const minutes = minHours * 60 + rng.int((maxHours - minHours) * 60 + 1);
  return minutes * 60_000;
}

const DAY = 24 * HOUR_MS;

export type Guard = Pick<PlayerState, "shieldUntil" | "nightStart" | "nightOffUntil">;

/**
 * Fin de la nuit protégée en cours, ou 0 si le joueur n'est pas dans sa nuit (pas réglée,
 * pas l'heure, ou rompue parce qu'il a attaqué).
 */
export function nightEnd(state: Omit<Guard, "shieldUntil">, at: number): number {
  if (state.nightStart === null) return 0;
  const length = BALANCE.rivals.night.hours * HOUR_MS;
  const today = at - (at % DAY) + state.nightStart * 60_000;
  for (const start of [today, today - DAY]) {
    const end = start + length;
    if (at >= start && at < end) return at >= state.nightOffUntil ? end : 0;
  }
  return 0;
}

/** Instant jusqu'auquel le joueur est à l'abri : bouclier, mode absent ou nuit. */
export function protectedUntil(state: Guard, at: number): number {
  return Math.max(state.shieldUntil, nightEnd(state, at));
}

/**
 * Nouveau joueur : il connaît les rivaux mais personne ne l'a encore attaqué, parce qu'il n'a
 * ni atteint le palier où la protection s'arrête, ni attaqué lui-même.
 */
export function isNewcomer(state: PlayerState): boolean {
  return (
    state.nextRaidAt === null &&
    state.tier >= BALANCE.organelles.wall.tier &&
    state.tier < BALANCE.rivals.incoming.newcomerUntilTier
  );
}

export function attackEndsShield(state: PlayerState, at: number): boolean {
  return protectedUntil(state, at) > at || isNewcomer(state);
}

export const keepsShield = (
  state: Pick<PlayerState, "firstRaidDone" | "tier">,
  isAgainstRobot: boolean,
): boolean => isAgainstRobot && !state.firstRaidDone && state.tier <= elementTier("rivals");

/** Attaquer fait tomber toute protection : les rivaux peuvent revenir plus tôt. */
export function dropShield(state: PlayerState, at: number): PlayerState {
  if (!attackEndsShield(state, at)) return state;
  const night = nightEnd(state, at);
  const newcomer = isNewcomer(state);
  const soon = at + nextDelay(state, at);
  return {
    ...state,
    shieldUntil: Math.min(state.shieldUntil, at),
    // La nuit en cours est perdue ; les suivantes reviennent.
    nightOffUntil: Math.max(state.nightOffUntil, night),
    // Le nouveau joueur qui attaque entre dans la mêlée : les rivaux viendront.
    nextRaidAt:
      state.nextRaidAt === null ? (newcomer ? soon : null) : Math.min(state.nextRaidAt, soon),
  };
}

/** Régler l'heure de sa nuit. On ne peut pas la déplacer tous les jours pour rester à l'abri. */
export function setNight(state: PlayerState, minute: number, at: number): PlayerState {
  return {
    ...state,
    nightStart: minute,
    nightReadyAt: at + BALANCE.rivals.night.changeHours * HOUR_MS,
  };
}

/** Mode absent : une longue protection. On ne peut la reprendre qu'après un délai. */
export function goAway(state: PlayerState, at: number): PlayerState {
  const away = BALANCE.rivals.away;
  const shieldUntil = at + away.hours * HOUR_MS;
  return {
    ...state,
    shieldUntil,
    // Un nouveau joueur reste un nouveau joueur : rien n'est programmé contre lui.
    nextRaidAt: state.nextRaidAt === null ? null : shieldUntil + nextDelay(state, at),
    awayReadyAt: shieldUntil + away.restHours * HOUR_MS,
  };
}

/** L'heure de l'attaque prévue, si elle tombe dans les `minutes` qui viennent, hors de sa nuit. */
function incomingWithin(state: PlayerState, minutes: number): number | null {
  const at = state.nextRaidAt;
  if (at === null || at < state.now) return null;
  if (at - state.now > minutes * 60_000) return null;
  if (nightEnd(state, at) > at) return null;
  return at;
}

/**
 * L'attaque qui approche : son heure, si elle tombe dans les minutes qui viennent. Le joueur
 * est prévenu un peu avant (plus tôt avec l'Œil des 27 chemins), le temps de réagir. Rien, si
 * elle tombera pendant sa nuit.
 */
export function attackWarning(state: PlayerState): number | null {
  return incomingWithin(state, warningMinutes(state));
}

/**
 * L'attaque est imminente : la cellule ne peut plus partir. La fenêtre est la même pour tous ;
 * l'Œil annonce l'attaque plus tôt, il ne bloque pas plus longtemps (ADR 0069, pas de malus).
 */
export function attackImminent(state: PlayerState): boolean {
  return incomingWithin(state, BALANCE.rivals.incoming.warningMinutes) !== null;
}

/** Un bouclier de plus : la protection s'allonge, et l'attaque prévue attend qu'elle tombe. */
export function raiseShield(state: PlayerState, hours: number, at: number): PlayerState {
  const shieldUntil = Math.max(state.shieldUntil, at) + hours * HOUR_MS;
  return {
    ...state,
    shieldUntil,
    nextRaidAt:
      state.nextRaidAt === null
        ? null
        : Math.max(state.nextRaidAt, shieldUntil + nextDelay(state, at)),
  };
}

/** Quand la protection du nouveau joueur s'arrête, la première attaque est programmée. */
export function ensureIncoming(state: PlayerState, at: number): PlayerState {
  if (state.nextRaidAt !== null || state.tier < BALANCE.rivals.incoming.newcomerUntilTier) {
    return state;
  }
  return { ...state, nextRaidAt: Math.max(at, state.shieldUntil) + nextDelay(state, at) };
}
