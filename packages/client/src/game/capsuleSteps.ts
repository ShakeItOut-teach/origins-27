/**
 * Le déroulé de l'ouverture (ADR 0139) : une capsule à la fois, fermée puis ouverte, et le bilan
 * à la fin. « À la suite » enchaîne les capsules d'elles-mêmes, mais chacune s'ouvre quand même :
 * jamais deux à la fois, jamais une sautée.
 */
export interface CapsuleSteps {
  /** La capsule montrée, de 0 au nombre de coffres moins un. */
  readonly index: number;
  /** Ouverte : ce qui en est sorti est retourné. */
  readonly open: boolean;
  /** Les capsules suivantes s'ouvrent d'elles-mêmes, une à une. */
  readonly chain: boolean;
  /** Toutes ouvertes : le bilan. */
  readonly done: boolean;
}

export type CapsuleAction = "open" | "next" | "chain" | "tick";

export const FIRST_STEP: CapsuleSteps = { index: 0, open: false, chain: false, done: false };

/** Le pas suivant : ouvrir la capsule montrée, sinon passer à la suivante, sinon le bilan. */
function advance(steps: CapsuleSteps, total: number): CapsuleSteps {
  if (!steps.open) return { ...steps, open: true };
  if (steps.index + 1 < total) return { ...steps, index: steps.index + 1, open: false };
  return { ...steps, chain: false, done: true };
}

export function capsuleStep(
  steps: CapsuleSteps,
  action: CapsuleAction,
  total: number,
): CapsuleSteps {
  if (steps.done || total === 0) return { ...steps, done: true };
  switch (action) {
    case "open":
      return steps.open ? steps : { ...steps, open: true };
    case "next":
      return steps.open ? advance(steps, total) : steps;
    case "chain":
      return { ...advance(steps, total), chain: true };
    case "tick":
      return steps.chain ? advance(steps, total) : steps;
  }
}

/** Combien de capsules restent fermées après celle-ci. */
export function capsulesLeft(steps: CapsuleSteps, total: number): number {
  return Math.max(0, total - steps.index - 1);
}
