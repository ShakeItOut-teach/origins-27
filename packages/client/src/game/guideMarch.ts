import { marchViews } from "@o27/core";
import type { PlayerState } from "@o27/core";

export function firstMarch(state: PlayerState): { readonly size: number } {
  const march = marchViews(state)[0];
  return march === undefined || march.status === "out" ? { size: 0 } : march;
}

export const TEAM: readonly string[] = ["march-pick-1", "party-all"].map(
  (name) => `[data-testid="${name}"][aria-pressed="false"]:not(:disabled)`,
);
