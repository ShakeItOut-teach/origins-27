/**
 * Ce qui sort de chaque capsule d'œufs (ADR 0139), lu dans les événements du moteur : l'ordre
 * ouvre les coffres d'un coup, l'écran les montre un à un (« on ouvre un coffre par un coffre »).
 * Rien n'est tiré ici : le contenu est fixé par le moteur avant la première capsule.
 */
import { heroCellsNeeded } from "@o27/core";
import type { GameEvent, Heroes } from "@o27/core";
import type { ChestRank, HeroId } from "@o27/data";

/**
 * Ce que montre une carte retournée :
 * - `new` : un héros entier, nouveau ;
 * - `star` : un héros déjà là, qui gagne une étoile ;
 * - `amber` : un héros déjà à toutes ses étoiles, changé en ambre ;
 * - `cells` : des cellules d'un héros, pas encore assez ;
 * - `formed` : des cellules qui en réunissent assez, le héros arrive (ou gagne une étoile).
 */
export type RevealKind = "new" | "star" | "amber" | "cells" | "formed";

export interface Reveal {
  readonly hero: HeroId;
  readonly kind: RevealKind;
  /** Les cellules du coffre (0 pour un héros entier). */
  readonly cells: number;
  /** Les cellules réunies vers ce héros après ce coffre. */
  readonly gathered: number;
  readonly need: number;
  /** Les étoiles du héros après ce coffre. */
  readonly stars: number;
  readonly amber: number;
  readonly guaranteed: boolean;
  readonly arrival: boolean;
  /** Le rang du coffre et ses accélérateurs (ADR 0139). */
  readonly rank: ChestRank;
  readonly boosts: number;
}

type Opened = Extract<GameEvent, { readonly type: "heroChestOpened" }>;
type Gained = Extract<GameEvent, { readonly type: "heroGained" }>;

function kindOf(opened: Opened, gained: Gained | undefined): RevealKind {
  if (gained === undefined) return "cells";
  if (opened.cells > 0) return "formed";
  if (gained.amber > 0) return "amber";
  return gained.stars === 0 ? "new" : "star";
}

/** Les cartes, une par coffre ouvert, dans l'ordre ; `before` : les héros avant l'ordre. */
export function revealsOf(events: readonly GameEvent[], before: Heroes): Reveal[] {
  const reveals: Reveal[] = [];
  const cells = new Map<HeroId, number>();
  const stars = new Map<HeroId, number>();
  let opened: Opened | null = null;
  let gained: Gained | undefined;
  const flush = (): void => {
    if (opened === null) return;
    const hero = opened.hero;
    const need = heroCellsNeeded(hero);
    const total = (cells.get(hero) ?? before.cells[hero]) + opened.cells;
    const gathered = total % need;
    cells.set(hero, gathered);
    const star = gained?.stars ?? stars.get(hero) ?? before.owned[hero]?.stars ?? 0;
    stars.set(hero, star);
    reveals.push({
      hero,
      kind: kindOf(opened, gained),
      cells: opened.cells,
      gathered,
      need,
      stars: star,
      amber: gained?.amber ?? 0,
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
      gained = undefined;
    } else if (event.type === "heroGained") {
      gained = event;
    }
  }
  flush();
  return reveals;
}

/** Le bilan d'une ouverture : les héros nouveaux, les étoiles et les cellules gagnées. */
export interface RevealSummary {
  /** Les héros sortis des capsules, chacun une fois, dans l'ordre. */
  readonly heroes: readonly HeroId[];
  readonly newHeroes: readonly HeroId[];
  readonly stars: number;
  readonly cells: number;
  readonly amber: number;
  /** Les accélérateurs de tous ces coffres. */
  readonly boosts: number;
}

export function summaryOf(reveals: readonly Reveal[]): RevealSummary {
  const fresh = (reveal: Reveal) =>
    reveal.kind === "new" || (reveal.kind === "formed" && reveal.stars === 0);
  return {
    heroes: [...new Set(reveals.map((reveal) => reveal.hero))],
    newHeroes: reveals.filter(fresh).map((reveal) => reveal.hero),
    stars: reveals.filter(
      (reveal) => !fresh(reveal) && reveal.kind !== "cells" && reveal.amber === 0,
    ).length,
    cells: reveals.reduce((sum, reveal) => sum + reveal.cells, 0),
    amber: reveals.reduce((sum, reveal) => sum + reveal.amber, 0),
    boosts: reveals.reduce((sum, reveal) => sum + reveal.boosts, 0),
  };
}
