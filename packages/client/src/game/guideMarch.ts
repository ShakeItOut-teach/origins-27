import { marchViews } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import type { GuideAim } from "./guideSteps";

export function firstMarch(state: PlayerState): {
  readonly size: number;
  readonly lead: HeroId | null;
} {
  const march = marchViews(state)[0];
  return march === undefined || march.status === "out" ? { size: 0, lead: null } : march;
}

export function marchTeam(state: PlayerState): GuideAim {
  const { size, lead } = firstMarch(state);
  const aim = { at: '[data-testid="march-save"]', marks: true } as const;
  const hero = lead ?? state.heroes.defense;
  if (hero === null) return { ...aim, say: "guide.marchAlone", fill: { n: size } };
  const say = lead === null ? "guide.marchKeeper" : "guide.marchTeam";
  return { ...aim, say, fill: { n: size, hero: { hero } } };
}
