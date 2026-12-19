/**
 * Le prix des premiers rangs du Noyau (ADR 0140) : le rang 2 a son propre prix, pour que le
 * premier Noyau monte avec la seule production de la cellule ; les rangs suivants rejoignent le
 * prix ordinaire du rang `regularFromRank` par une progression régulière (géométrique), et le
 * prix ordinaire reprend à ce rang-là. Calcul en entiers exacts : même prix partout.
 */
import { BALANCE } from "@o27/data";
import { MICRO } from "./types";

/** Un prix d'ATP et de lipides, en millionièmes, sans bonus. */
export interface SugarBricks {
  readonly sugar: number;
  readonly bricks: number;
}

/** La racine n-ième entière (arrondie vers le bas) de `value`, cherchée entre `low` et `high`. */
function integerRoot(value: bigint, n: bigint, low: bigint, high: bigint): bigint {
  let below = low;
  let above = high + 1n;
  while (above - below > 1n) {
    const middle = (below + above) / 2n;
    if (middle ** n <= value) below = middle;
    else above = middle;
  }
  return below;
}

/**
 * Le pas `step` sur `steps` d'une progression géométrique de `first` à `last` (millionièmes),
 * arrondi à l'unité inférieure : la racine `steps`-ième de first^(steps − step) × last^step.
 */
function between(first: number, last: number, step: number, steps: number): number {
  const [a, b] = [BigInt(first), BigInt(last)];
  const product = a ** BigInt(steps - step) * b ** BigInt(step);
  const low = a < b ? a : b;
  const high = a < b ? b : a;
  const root = Number(integerRoot(product, BigInt(steps), low, high));
  return Math.floor(root / MICRO) * MICRO;
}

/** Le Noyau à ce rang suit-il la règle des premiers rangs (du rang 2 à la veille du prix ordinaire) ? */
export function isEarlyNucleusRank(toLevel: number): boolean {
  return toLevel >= 2 && toLevel < BALANCE.nucleusRule.regularFromRank;
}

/**
 * Le prix du Noyau à l'un de ses premiers rangs, sans bonus. `regular` est son prix ordinaire au
 * rang `regularFromRank`, celui que la progression rejoint.
 */
export function earlyNucleusPrice(toLevel: number, regular: SugarBricks): SugarBricks {
  const rule = BALANCE.nucleusRule;
  const steps = rule.regularFromRank - 2;
  const step = toLevel - 2;
  return {
    sugar: between(rule.firstRank.sugar * MICRO, regular.sugar, step, steps),
    bricks: between(rule.firstRank.bricks * MICRO, regular.bricks, step, steps),
  };
}
