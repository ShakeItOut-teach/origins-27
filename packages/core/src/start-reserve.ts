/**
 * La réserve de départ (ADR 0141) : pendant les premiers jours de la saison, la réserve d'une
 * ressource qui se produit garde, en plus de la réserve ordinaire, quelques heures de sa
 * production : de quoi tenir une nuit sans rien perdre. Le plafond lui-même se calcule dans `capacity` (stats.ts), seul endroit
 * que lisent le serveur, l'écran et les robots.
 */
import { BALANCE } from "@o27/data";
import type { PlayerState } from "./types";
import { seasonDay } from "./unlock";

const HOUR_MS = 3_600_000;

/**
 * Le temps de production que la réserve garde en plus, en millisecondes, à l'instant de
 * l'état ; 0 une fois la réserve de départ finie.
 */
export function startReserveMs(state: PlayerState): number {
  return seasonDay(state, state.now) <= BALANCE.startReserve.lastDay
    ? BALANCE.startReserve.hours * HOUR_MS
    : 0;
}
