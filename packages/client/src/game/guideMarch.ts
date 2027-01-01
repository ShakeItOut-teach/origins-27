import { marchViews } from "@o27/core";
import type { PlayerState } from "@o27/core";

export function firstMarch(state: PlayerState): { readonly size: number } {
  const march = marchViews(state)[0];
  return march === undefined || march.status === "out" ? { size: 0 } : march;
}

export const EVERYONE = '[data-testid="party-all"][aria-pressed="false"]:not(:disabled)';
