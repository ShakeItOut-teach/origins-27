/**
 * Le prix et la durée des premiers rangs du Noyau (ADR 0140) : le rang 2 a son propre prix et sa
 * propre durée, pour que le premier Noyau monte vite avec la seule production de la cellule ; les
 * rangs suivants rejoignent ceux du rang `regularFromRank` par une progression régulière
 * (géométrique), et le prix et la durée ordinaires reprennent à ce rang-là. Calcul en entiers exacts : même prix partout.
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
 * Le pas `step` sur `steps` d'une progression géométrique de `first` à `last`, arrondi vers le
 * bas à un multiple de `unit` : la racine `steps`-ième de first^(steps − step) × last^step.
 */
function between(
  first: number,
  last: number,
  steps: number,
  at: { step: number; unit: number },
): number {
  const [a, b] = [BigInt(first), BigInt(last)];
  const product = a ** BigInt(steps - at.step) * b ** BigInt(at.step);
  const low = a < b ? a : b;
  const high = a < b ? b : a;
  const root = Number(integerRoot(product, BigInt(steps), low, high));
  return Math.floor(root / at.unit) * at.unit;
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
  const at = { step: toLevel - 2, unit: MICRO };
  return {
    sugar: between(rule.firstRank.sugar * MICRO, regular.sugar, steps, at),
    bricks: between(rule.firstRank.bricks * MICRO, regular.bricks, steps, at),
  };
}

/**
 * La durée du chantier du Noyau à l'un de ses premiers rangs, en millisecondes, sans bonus et à la
 * seconde près : la même progression régulière, de `firstRank.seconds` au rang 2 jusqu'à
 * `regular`, sa durée ordinaire au rang `regularFromRank`.
 */
export function earlyNucleusDuration(toLevel: number, regular: number): number {
  const rule = BALANCE.nucleusRule;
  const at = { step: toLevel - 2, unit: 1000 };
  return between(rule.firstRank.seconds * 1000, regular, rule.regularFromRank - 2, at);
}
