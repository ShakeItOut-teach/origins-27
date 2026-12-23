import { HEROES } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import type { Reveal, RevealKind } from "../game/heroReveal";

export const RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
] as const satisfies readonly HeroRarity[];

const HERO_OF: Readonly<Record<HeroRarity, HeroId>> = {
  common: "heros-ammonite",
  uncommon: "heros-coelacanthe",
  rare: "heros-ichtyosaure",
  epic: "heros-dunkleosteus",
  legendary: "heros-mosasaure",
  mythic: "heros-megalodon",
};

const BY_KIND: Readonly<Record<RevealKind, Partial<Reveal>>> = {
  new: {},
  star: { stars: 2, known: true },
  amber: { stars: HEROES.maxStars, amber: 30, known: true },
  cells: { cells: 5, gathered: 12 },
  formed: { cells: 5, gathered: 2 },
};

export function revealFor(
  rarity: HeroRarity,
  kind: RevealKind,
  extra: Partial<Reveal> = {},
): Reveal {
  return {
    hero: HERO_OF[rarity],
    kind,
    cells: 0,
    gathered: 0,
    need: 60,
    known: false,
    stars: 0,
    amber: 0,
    guaranteed: false,
    arrival: false,
    rank: "standard",
    boosts: 1,
    ...BY_KIND[kind],
    ...extra,
  };
}
