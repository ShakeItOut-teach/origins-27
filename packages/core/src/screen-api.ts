/**
 * Les règles que l'écran lit au lieu de les refaire (F-01) : la force contre une cible, qui
 * l'emporte, ce qu'un combat prend, qui est à portée, le visage d'un rival. Les mêmes fonctions
 * que le moteur, rangées à part pour que `index.ts` reste sous sa taille (règle C-03).
 */
export { recommendRefusal } from "./alliance";
export { allianceGains } from "./alliance-gains";
export type { AllianceGain } from "./alliance-gains";
export { techBonus } from "./banners";
export { losesWithout } from "./battle";
export { heldAt, occupantSince } from "./crowd";
export { donationPlan, donationsBackAt, givenToday } from "./donation-plan";
export type { DonationLot, DonationPlan } from "./donation-plan";
export { eventInReach } from "./events";
export { restingMs } from "./expeditions";
export { raidEnergy } from "./first-raid";
export { higherDeposits, reachableDeposits } from "./gather";
export { plannedLosses } from "./hunt";
export { leviathanRefusal } from "./leviathan";
export { zoneFacts } from "./ocean";
export { organelleGains, soldLevel } from "./organelle-gains";
export { modifierChange } from "./stats";
export type { OrganelleGain } from "./organelle-gains";
export { figureGap, outlineGap, titleLineage } from "./portrait";
export type { PortraitGap } from "./portrait";
export {
  findPredator,
  oceanPredators,
  predatorInReach,
  predatorOffer,
  reachablePredators,
} from "./predators";
export type { Predator } from "./predators";
export { organelleOpen } from "./open-organelles";
export { lockedIn, lockedSize } from "./splice-lots";
export { maxSpliced, spliceNext, spliceOffer, spliceSchedule, spliceTop } from "./splicing";
export type { SpliceBatch, SpliceOffer } from "./splicing";
export { attackEndsShield, keepsShield } from "./protection";
export { forceAgainst, higherRivals, isPlayerId, rivalFace } from "./rivals";
export { marginSpan } from "./span";
export { isSpecimen, specimenAt } from "./specimen";
export type { OrganismName } from "./specimen";
export { humanSeen, nextSpyAt } from "./spy";
export { isSheltered } from "./versus";
export { shownHue } from "./vitrine";
export {
  PASSAGE_CODE_LENGTH,
  codeDigits,
  codeShown,
  codeSpelled,
  isPassageCode,
  passageCodeFrom,
} from "./passageCode";
