export type CapsuleMoment = "closed" | "shaking" | "open";

export interface CapsuleSteps {
  readonly index: number;
  readonly moment: CapsuleMoment;
  readonly chain: boolean;
  readonly done: boolean;
}

export type CapsuleAction = "touch" | "next" | "chain" | "tick" | "all";

export type CapsulePace = "first" | "all";

export const FIRST_STEP: CapsuleSteps = {
  index: 0,
  moment: "closed",
  chain: false,
  done: false,
};

const LATER: Readonly<Record<"closed" | "shaking", CapsuleMoment>> = {
  closed: "shaking",
  shaking: "open",
};

function following(steps: CapsuleSteps, total: number): CapsuleSteps {
  if (steps.index + 1 < total) return { ...steps, index: steps.index + 1, moment: "shaking" };
  return { ...steps, chain: false, done: true };
}

export function capsuleStep(
  steps: CapsuleSteps,
  action: CapsuleAction,
  total: number,
): CapsuleSteps {
  if (steps.done || total === 0) return { ...steps, done: true };
  if (action === "all" && steps.moment !== "closed") return { ...steps, chain: false, done: true };
  if (steps.moment !== "open") {
    if (action === "touch" || (action === "tick" && steps.moment === "shaking"))
      return { ...steps, moment: LATER[steps.moment] };
    return steps;
  }
  switch (action) {
    case "touch":
    case "all":
      return steps;
    case "next":
      return following(steps, total);
    case "chain":
      return { ...following(steps, total), chain: true };
    case "tick":
      return steps.chain ? following(steps, total) : steps;
  }
}

export function capsulesLeft(steps: CapsuleSteps, total: number): number {
  return Math.max(0, total - steps.index - 1);
}

export function hasSummary(total: number): boolean {
  return total > 1;
}

export function nextWord(
  left: number,
  total: number,
): "hero.next" | "hero.summary" | "action.continue" {
  if (left > 0) return "hero.next";
  return hasSummary(total) ? "hero.summary" : "action.continue";
}
