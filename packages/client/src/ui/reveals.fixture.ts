import { HEROES } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import type { Reveal } from "../game/heroReveal";
import type { RevealKind } from "../game/revealKind";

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
  double: { cells: 70, gathered: 72, known: true },
  cells: { cells: 5, gathered: 7 },
  formed: { cells: 5, gathered: 2 },
};

export function revealFor(
  rarity: HeroRarity,
  kind: RevealKind,
  extra: Partial<Reveal> = {},
): Reveal {
  const full = extra.full ?? false;
  return {
    hero: HERO_OF[rarity],
    kind,
    cells: 0,
    gathered: 0,
    need: HEROES.rarities[rarity].cells,
    known: false,
    full,
    gauged: !full,
    amber: 2,
    guaranteed: false,
    arrival: false,
    rank: "standard",
    boosts: 1,
    ...BY_KIND[kind],
    ...extra,
  };
}
