/**
 * L'allure de la cellule, hors du dessin : ses couleurs, tirées de la couleur propre à la créature,
 * et les ondes de sa membrane. L'icône du jeu (`scripts/make-icons.cjs`) recopie les teintes et
 * les ondes ; `theme/icons.test.ts` les compare (ADR 0155, ADR 0157).
 */

/** Couleur HSL (teinte en degrés, saturation et lumière de 0 à 1) vers un entier RGB. */
export function hsl(h: number, s: number, l: number): number {
  const hue = (((h % 360) + 360) % 360) / 60;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const m = l - chroma / 2;
  const [r, g, b] =
    hue < 1
      ? [chroma, x, 0]
      : hue < 2
        ? [x, chroma, 0]
        : hue < 3
          ? [0, chroma, x]
          : hue < 4
            ? [0, x, chroma]
            : hue < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const channel = (value: number): number => Math.round((value + m) * 255);
  return (channel(r) << 16) | (channel(g) << 8) | channel(b);
}

/**
 * Les ondes de la membrane : chacune ajoute au rayon `amplitude` × sin(`lobes` × angle +
 * `speed` × temps). L'icône du jeu (`scripts/make-icons.cjs`) les recopie, un test les compare.
 */
export const MEMBRANE_WAVES = [
  { amplitude: 0.04, lobes: 3, speed: 0.9 },
  { amplitude: 0.025, lobes: 5, speed: -1.3 },
  { amplitude: 0.012, lobes: 9, speed: 2.1 },
] as const;

/**
 * Les teintes de la cellule, tirées de la couleur de la créature : un écart de teinte, une
 * saturation et une lumière. L'icône du jeu les recopie, un test les compare.
 */
export const CELL_TINTS = {
  /** Le trait : couleur d'os, à peine teinté par la couleur propre à la créature. */
  glow: { shift: 0, saturation: 0.22, lightness: 0.88 },
  /** Le lavis du corps. */
  wash: { shift: 0, saturation: 0.4, lightness: 0.42 },
  /** Les grains de pigment. */
  spot: { shift: 40, saturation: 0.45, lightness: 0.62 },
} as const;

/** Une teinte de la cellule, pour la couleur `hue` de la créature. */
export function cellTint(
  hue: number,
  tint: { readonly shift: number; readonly saturation: number; readonly lightness: number },
): number {
  return hsl(hue + tint.shift, tint.saturation, tint.lightness);
}
