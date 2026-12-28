/**
 * Les gains soudains : ce qui fait monter un compteur d'un coup (un toucher, un coffre, une
 * récolte qui rentre, un butin), par opposition à la production, qui le fait monter doucement.
 * L'écran les fête : des grains volent jusqu'au compteur. Aucune règle de jeu ici.
 */

/** Au-delà de ce temps de jeu entre deux images, c'est un saut d'horloge (un retour d'absence). */
const LONGEST_MS = 30 * 60_000;

/**
 * La part d'une hausse que la production n'explique pas ; 0 s'il n'y en a pas.
 * `rate` est la production par milliseconde ; `unit` est la plus petite quantité qu'on fête.
 */
export function suddenGain(
  before: number,
  after: number,
  elapsedMs: number,
  rate: number,
  unit: number,
): number {
  if (elapsedMs < 0 || elapsedMs > LONGEST_MS) return 0;
  const produced = Math.max(0, rate) * elapsedMs;
  const extra = after - before - produced;
  // Il faut au moins une unité entière, et nettement plus qu'un arrondi de la production.
  return extra >= unit && extra > produced * 0.1 ? extra : 0;
}

/** Combien de grains pour un gain : un seul pour une miette, puis de trois à neuf. */
export function grainCount(gain: number, unit: number): number {
  if (gain < unit) return 1;
  return Math.min(9, 3 + Math.floor(Math.log10(gain / unit) * 2));
}

/** Une ressource qui monte d'un coup, et de combien. */
export interface SuddenGain<Id extends string> {
  readonly id: Id;
  readonly gain: number;
}

/**
 * Les gains soudains entre deux images, ressource par ressource. Rien tant qu'un coffre est
 * ouvert : son voile cache les compteurs, et son butin part quand il se referme
 * (`lootFlight.ts`).
 */
export function suddenGains<Id extends string>(
  ids: readonly Id[],
  frame: {
    readonly before: Readonly<Record<Id, number>>;
    readonly after: Readonly<Record<Id, number>>;
    readonly elapsedMs: number;
    readonly rateOf: (id: Id) => number;
    readonly unit: number;
    readonly chestOpen: boolean;
  },
): SuddenGain<Id>[] {
  if (frame.chestOpen) return [];
  const { before, after, elapsedMs, rateOf, unit } = frame;
  return ids
    .map((id) => ({ id, gain: suddenGain(before[id], after[id], elapsedMs, rateOf(id), unit) }))
    .filter((found) => found.gain > 0);
}

export interface EnergyFrame {
  readonly energy: number;
  readonly refills: boolean;
}

export function energyRefill(
  before: EnergyFrame,
  after: EnergyFrame,
  frame: { readonly elapsedMs: number; readonly chestOpen: boolean },
): number {
  if (!(before.refills || after.refills) || frame.chestOpen) return 0;
  return suddenGain(before.energy, after.energy, frame.elapsedMs, 0, 1);
}

/** L'angle d'or, en radians : deux grains qui se suivent ne partent jamais du même côté. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * D'où part un grain, autour du point de départ, à `radius` pixels au plus. Sans hasard : la
 * place suit le numéro du grain, tournant de l'angle d'or à chaque fois.
 */
export function grainOffset(serial: number, radius: number): { x: number; y: number } {
  const distance = radius * (((serial * 0.618_034) % 1) * 0.8 + 0.2);
  return {
    x: Math.cos(serial * GOLDEN_ANGLE) * distance,
    y: Math.sin(serial * GOLDEN_ANGLE) * distance,
  };
}
