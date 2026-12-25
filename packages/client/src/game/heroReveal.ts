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

export type SummaryState = "unlocked" | "owned" | "toFind";

export interface SummaryHero {
  readonly hero: HeroId;
  readonly state: SummaryState;
  readonly cells: number;
  readonly gathered: number;
  readonly need: number;
  readonly gauged: boolean;
  readonly full: boolean;
}

export interface RevealSummary {
  readonly heroes: readonly SummaryHero[];
  readonly amber: number;
  readonly boosts: number;
}

const sum = (reveals: readonly Reveal[], part: "cells" | "amber" | "boosts"): number =>
  reveals.reduce((total, reveal) => total + reveal[part], 0);

function stateOf(mine: readonly Reveal[], last: Reveal): SummaryState {
  if (mine.some(isUnlocked)) return "unlocked";
  return isToFind(last) ? "toFind" : "owned";
}

function lineOf(mine: readonly Reveal[], last: Reveal): SummaryHero {
  const state = stateOf(mine, last);
  const { hero, gathered, need, full } = last;
  const gauged = last.gauged && state !== "unlocked";
  return { hero, state, cells: sum(mine, "cells"), gathered, need, gauged, full };
}

function closeness({ state, gauged, gathered, need }: SummaryHero): number {
  if (state === "unlocked") return Infinity;
  return gauged ? gathered / need : -1;
}

export function summaryOf(reveals: readonly Reveal[]): RevealSummary {
  const lines = new Map<HeroId, SummaryHero>();
  for (const last of reveals) {
    const mine = reveals.filter(({ hero }) => hero === last.hero);
    lines.set(last.hero, lineOf(mine, last));
  }
  const heroes = [...lines.values()].sort((a, b) => {
    const [first, second] = [closeness(a), closeness(b)];
    return first === second ? 0 : second - first;
  });
  return { heroes, amber: sum(reveals, "amber"), boosts: sum(reveals, "boosts") };
}
