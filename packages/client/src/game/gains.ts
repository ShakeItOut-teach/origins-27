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

/** L'angle d'or, en radians : des grains posés à ce pas ne s'alignent jamais. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Le rayon de la poignée de grains au départ, en pixels. */
const SPREAD = 18;

/**
 * Où part le grain n° `index` d'une poignée de `count`, autour du point de départ : en
 * tournesol, à l'angle d'or, du centre vers le bord. Le même rang donne toujours la même place :
 * pas de hasard (règle F-18).
 */
export function grainOffset(
  index: number,
  count: number,
): { readonly x: number; readonly y: number } {
  const radius = SPREAD * Math.sqrt((index + 0.5) / Math.max(1, count));
  const angle = index * GOLDEN_ANGLE;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}
