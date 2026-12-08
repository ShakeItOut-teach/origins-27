/**
 * Une question posée au moteur à chaque rendu (quatre par seconde) ne change guère d'un rendu à
 * l'autre (QV-02 bis). On garde la réponse le temps d'une seconde de jeu, et on la redemande tout
 * de suite quand ce qu'elle lit change : chaque question dit ce qu'elle lit (une clé exacte, et
 * des quantités qui ne doivent pas baisser).
 * Ce qui n'est pas lu attend la seconde suivante, dans les deux sens : des quantités qui montent,
 * et ce que le temps seul fait changer (un repos qui finit, un bouclier qui tombe, un événement
 * qui s'achève). Une pastille ou un bouton peut donc arriver, ou rester, jusqu'à une seconde de
 * trop. Le moteur reste seul juge : un ordre envoyé dans cette seconde reçoit son refus et sa
 * raison.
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
