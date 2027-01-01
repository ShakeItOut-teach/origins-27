import { starPlan } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import type { GuideAim, GuideLook } from "./guideSteps";
import { summaryOf } from "./heroReveal";
import type { Reveal, SummaryHero } from "./heroReveal";
import { isUnlocked } from "./revealKind";

const inScene = (name: string): string => `.capsule-veil [data-testid="${name}"]`;
const NEXT = inScene("capsule-next");
const CARD = inScene("capsule-anywhere");

type Said = Pick<GuideAim, "say" | "fill">;

const named = (hero: HeroId, n = 0): GuideAim["fill"] => ({ hero: { hero }, n });

function canStar({ heroes }: PlayerState, { hero, gathered }: Reveal): boolean {
  const cells = { ...heroes.cells, [hero]: gathered };
  return !("error" in starPlan({ ...heroes, cells }, hero));
}

export function revealSays(state: PlayerState, reveal: Reveal): Said {
  const { hero, kind, known, gathered, need } = reveal;
  if (isUnlocked(reveal)) return { say: "guide.heroNew", fill: named(hero) };
  if (kind === "double") return { say: "guide.heroTwice", fill: named(hero) };
  if (!known) {
    const left = need - gathered;
    const say = left === 1 ? "guide.essencesOne" : "guide.essences";
    return { say, fill: named(hero, left) };
  }
  const say = canStar(state, reveal) ? "guide.starReady" : "guide.heroMine";
  return { say, fill: named(hero) };
}

const leftFor = ({ need, gathered }: SummaryHero): number => need - gathered;

function nearSays(heroes: readonly SummaryHero[]): (Said & { readonly hero: HeroId }) | null {
  const near = heroes
    .filter(({ state }) => state === "toFind")
    .sort((one, other) => leftFor(one) - leftFor(other))[0];
  if (near === undefined) return null;
  const left = leftFor(near);
  const say = left === 1 ? "guide.nearOne" : "guide.near";
  return { hero: near.hero, say, fill: named(near.hero, left) };
}

export function summarySays(
  reveals: readonly Reveal[],
  isFirst: boolean,
): (Said & { readonly hero: HeroId }) | null {
  const { heroes } = summaryOf(reveals);
  const near = nearSays(heroes);
  if (isFirst && near !== null) return near;
  const won = heroes.find(({ state }) => state === "unlocked");
  if (won !== undefined) return { hero: won.hero, say: "guide.heroNew", fill: named(won.hero) };
  const fed = heroes.find(({ state, cells }) => state === "owned" && cells > 0);
  if (fed !== undefined) return { hero: fed.hero, say: "guide.fed", fill: named(fed.hero) };
  return near;
}

export function openingAims({ state, opening }: GuideLook): readonly GuideAim[] {
  const egg: GuideAim = {
    at: `${inScene("capsule-egg")}:not(:disabled)`,
    lit: CARD,
    say: "guide.chest",
  };
  if (opening === undefined || opening === null) return [egg];
  const { reveals, index, over } = opening;
  if (over) {
    const said = summarySays(reveals, state.heroes.opened <= reveals.length);
    if (said === null) return [];
    const { hero, ...words } = said;
    const lit = `${inScene("capsule-summary")} [data-hero="${hero}"]`;
    return [{ at: inScene("summary-continue"), lit, ...words }];
  }
  const reveal = reveals[index];
  return reveal === undefined
    ? [egg]
    : [{ at: NEXT, lit: CARD, ...revealSays(state, reveal) }, egg];
}
