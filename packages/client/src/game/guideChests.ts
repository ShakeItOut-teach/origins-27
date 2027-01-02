import { starPlan } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import type { GuideAim, GuideLook } from "./guideAim";
import { summaryOf } from "./heroReveal";
import type { Reveal, SummaryHero } from "./heroReveal";
import { isUnlocked } from "./revealKind";

const inScene = (name: string): string => `.capsule-veil [data-testid="${name}"]`;
const NEXT = inScene("capsule-next");
const CHAIN = inScene("capsule-chain");
const SCENE = ".capsule-veil";
const CARD = inScene("capsule-anywhere");

type Said = Pick<GuideAim, "say" | "fill">;

const named = (hero: HeroId, n = 0): GuideAim["fill"] => ({ hero: { hero }, n });

function canStar({ heroes }: PlayerState, { hero, gathered }: Reveal): boolean {
  const cells = { ...heroes.cells, [hero]: gathered };
  return !("error" in starPlan({ ...heroes, cells }, hero));
}

const lacks = (hero: HeroId, left: number): Said => ({
  say: left === 1 ? "guide.essencesOne" : "guide.essences",
  fill: named(hero, left),
});

export function revealSays(state: PlayerState, reveal: Reveal): Said {
  const { hero, kind, known, gathered, need } = reveal;
  if (isUnlocked(reveal)) return { say: "guide.heroNew", fill: named(hero) };
  if (kind === "double") return { say: "guide.heroTwice", fill: named(hero) };
  if (!known) return lacks(hero, need - gathered);
  const say = canStar(state, reveal) ? "guide.starReady" : "guide.heroMine";
  return { say, fill: named(hero) };
}

const leftFor = ({ need, gathered }: SummaryHero): number => need - gathered;

function nearSays(heroes: readonly SummaryHero[]): (Said & { readonly hero: HeroId }) | null {
  const near = heroes
    .filter(({ state }) => state === "toFind")
    .sort((one, other) => leftFor(one) - leftFor(other))[0];
  return near === undefined ? null : { hero: near.hero, ...lacks(near.hero, leftFor(near)) };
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
  if (fed !== undefined) return { hero: fed.hero, say: "guide.heroMine", fill: named(fed.hero) };
  return near;
}

export function openingAims(
  { state, opening }: GuideLook,
  say: GuideAim["say"],
): readonly GuideAim[] {
  const egg: GuideAim = {
    at: `${inScene("capsule-egg")}:not(:disabled)`,
    lit: CARD,
    also: SCENE,
    say,
  };
  if (opening === undefined || opening === null) return [egg];
  const { reveals, index, over } = opening;
  if (over) {
    const said = summarySays(reveals, state.heroes.opened <= reveals.length);
    if (said === null) return [];
    const { hero, ...words } = said;
    const lit = `${inScene("capsule-summary")} [data-hero="${hero}"]`;
    return [{ at: inScene("summary-continue"), lit, also: SCENE, ...words }];
  }
  const reveal = reveals[index];
  if (reveal === undefined) return [egg];
  const shown = { lit: CARD, also: SCENE, ...revealSays(state, reveal) };
  return [{ at: CHAIN, ...shown }, { at: NEXT, ...shown }, egg];
}
