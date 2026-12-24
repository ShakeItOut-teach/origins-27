/**
 * Ce qui sort de chaque capsule d'œufs (ADR 0139), lu dans les événements du moteur : l'ordre
 * ouvre les coffres d'un coup, l'écran les montre un à un (« on ouvre un coffre par un coffre »).
 * Rien n'est tiré ici : le contenu est fixé par le moteur avant la première capsule.
 */
import { heroCellsNeeded, starUpCost } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { HERO_IDS } from "@o27/data";
import type { ChestRank, HeroId } from "@o27/data";
import { isToFind, isUnlocked } from "./revealKind";
import type { RevealKind } from "./revealKind";
import { isVisible } from "./unlock";

export interface Reveal {
  readonly hero: HeroId;
  readonly kind: RevealKind;
  readonly cells: number;
  /** Les cellules réunies vers ce héros après ce coffre. */
  readonly gathered: number;
  readonly need: number;
  readonly known: boolean;
  readonly full: boolean;
  readonly gauged: boolean;
  readonly amber: number;
  readonly guaranteed: boolean;
  readonly arrival: boolean;
  /** Le rang du coffre et ses accélérateurs (ADR 0139). */
  readonly rank: ChestRank;
  readonly boosts: number;
}

type Opened = Extract<GameEvent, { readonly type: "heroChestOpened" }>;
type Doubled = Extract<GameEvent, { readonly type: "heroDoubled" }>;

function kindOf(opened: Opened, gained: boolean, doubled: Doubled | null): RevealKind {
  if (doubled !== null) return "double";
  if (!gained) return "cells";
  return opened.cells > 0 ? "formed" : "new";
}

export function revealsOf(
  events: readonly GameEvent[],
  before: Pick<PlayerState, "heroes" | "tier">,
): Reveal[] {
  const grows = isVisible("heroGrowth", before.tier);
  const reveals: Reveal[] = [];
  const owned = new Set(HERO_IDS.filter((hero) => before.heroes.owned[hero] !== undefined));
  let opened: Opened | null = null;
  let gained = false;
  let doubled: Doubled | null = null;
  const flush = (): void => {
    if (opened === null) return;
    const hero = opened.hero;
    const need = heroCellsNeeded(hero);
    // Les cellules qui restent réunies : le moteur les compte dans l'événement du coffre (F-01).
    const gathered = opened.gathered;
    const known = owned.has(hero);
    const had = before.heroes.owned[hero];
    const full = grows && had !== undefined && starUpCost(hero, had) === null;
    if (gained) owned.add(hero);
    reveals.push({
      hero,
      kind: kindOf(opened, gained, doubled),
      cells: doubled?.cells ?? opened.cells,
      gathered,
      need,
      known,
      full,
      gauged: !known || (grows && !full),
      amber: grows ? opened.amber : 0,
      guaranteed: opened.guaranteed,
      arrival: opened.arrival,
      rank: opened.rank,
      boosts: opened.boosts,
    });
  };
  for (const event of events) {
    if (event.type === "heroChestOpened") {
      flush();
      opened = event;
      gained = false;
      doubled = null;
    } else if (event.type === "heroGained") {
      gained = true;
    } else if (event.type === "heroDoubled") {
      doubled = event;
    }
  }
  flush();
  return reveals;
}

export interface RevealSummary {
  /** Les héros sortis des capsules, chacun une fois, dans l'ordre. */
  readonly heroes: readonly HeroId[];
  readonly toFind: readonly HeroId[];
  readonly newHeroes: readonly HeroId[];
  readonly cells: number;
  readonly amber: number;
  /** Les accélérateurs de tous ces coffres. */
  readonly boosts: number;
}

export function summaryOf(reveals: readonly Reveal[]): RevealSummary {
  const heroes = [...new Set(reveals.map((reveal) => reveal.hero))];
  const found = new Set(reveals.filter((reveal) => !isToFind(reveal)).map(({ hero }) => hero));
  return {
    heroes,
    toFind: heroes.filter((hero) => !found.has(hero)),
    newHeroes: reveals.filter(isUnlocked).map((reveal) => reveal.hero),
    cells: reveals.reduce((sum, reveal) => sum + reveal.cells, 0),
    amber: reveals.reduce((sum, reveal) => sum + reveal.amber, 0),
    boosts: reveals.reduce((sum, reveal) => sum + reveal.boosts, 0),
  };
}
