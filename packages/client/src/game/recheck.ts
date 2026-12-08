/**
 * Une question posée au moteur à chaque rendu (quatre par seconde) ne change guère d'un rendu à
 * l'autre (QV-02 bis). On garde la réponse le temps d'une seconde de jeu, et on la redemande tout
 * de suite quand ce qu'elle lit change : un chantier lancé, un palier gagné, des réserves dépensées.
 * Seule une hausse (des réserves qui montent, une troupe qui sort de la Pouponnière) attend la
 * seconde suivante : la pastille ou le bouton arrive au plus une seconde plus tard.
 */

/** Une seconde de jeu : le plus longtemps qu'une réponse gardée peut attendre. */
export const RECHECK_MS = 1000;

/** Ce que la réponse lit : ce qui ne doit pas changer du tout, et des quantités qui ne doivent pas baisser. */
export interface Reading {
  readonly key: string;
  readonly amounts: readonly number[];
}

interface Kept<T> extends Reading {
  readonly second: number;
  readonly value: T;
}

function stillTrue<T>(kept: Kept<T> | undefined, second: number, reading: Reading): boolean {
  if (kept === undefined || kept.second !== second || kept.key !== reading.key) return false;
  if (kept.amounts.length !== reading.amounts.length) return false;
  return reading.amounts.every((amount, index) => amount >= (kept.amounts[index] ?? 0));
}

/** Une réponse gardée par objet (un rapport, par exemple), oubliée avec lui. */
export function keptPer<T>(): (owner: object, now: number, reading: Reading, ask: () => T) => T {
  const kept = new WeakMap<object, Kept<T>>();
  return (owner, now, reading, ask) => {
    const second = Math.floor(now / RECHECK_MS);
    const before = kept.get(owner);
    if (before !== undefined && stillTrue(before, second, reading)) return before.value;
    const value = ask();
    kept.set(owner, { ...reading, second, value });
    return value;
  };
}

/** Une seule réponse gardée : la dernière. */
export function keptOne<T>(): (now: number, reading: Reading, ask: () => T) => T {
  const owner = {};
  const ask = keptPer<T>();
  return (now, reading, compute) => ask(owner, now, reading, compute);
}
