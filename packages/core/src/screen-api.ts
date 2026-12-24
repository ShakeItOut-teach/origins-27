/**
 * Les règles que l'écran lit au lieu de les refaire (F-01) : la force contre une cible, qui
 * l'emporte, ce qu'un combat prend, qui est à portée, le visage d'un rival. Les mêmes fonctions
 * que le moteur, rangées à part pour que `index.ts` reste sous sa taille (règle C-03).
 */
export { losesWithout } from "./battle";
export { eventInReach } from "./events";
export { restingMs } from "./expeditions";
export { reachableDeposits } from "./gather";
export { devourRefusal, levelUpRefusal } from "./heroes";
export { plannedLosses } from "./hunt";
export { richWaterSpots } from "./moves";
export { leviathanRefusal } from "./leviathan";
export { zoneFacts } from "./ocean";
export { findPredator, oceanPredators, predatorOffer, reachablePredators } from "./predators";
export type { Predator } from "./predators";
export { attackEndsShield } from "./protection";
export { forceAgainst, rivalFace } from "./rivals";
export { marginSpan } from "./span";
export { humanSeen, nextSpyAt } from "./spy";
