/**
 * Les teintes de la planche noire, pour tout ce qui est dessiné par PixiJS (la cellule, la
 * goutte, l'océan). Ce sont les valeurs de `theme/tokens.css` (`--plate`, `--bone`,
 * `--ink` et les `--plate-*`), écrites ici en nombres parce que PixiJS ne lit pas les jetons.
 * Plus bas, les teintes de la cellule, tirées de la couleur propre à la créature.
 * Règles : docs/identite/charte.md, « La planche noire ».
 */
export const PLATE = {
  /** Le fond. */
  ground: 0x14110e,
  /** Le trait de la gravure, et le texte. */
  bone: 0xf1ebdd,
  /** La terre ferme : du papier au milieu de l'eau noire. */
  paper: 0xede6d6,
  ink: 0x1e1b18,
  // Les lavis, éclaircis pour rester lisibles sur le noir.
  gamboge: 0xe6b94a,
  prussian: 0x8fb4cf,
  verdigris: 0x8dbfaf,
  madder: 0xd98ba6,
  moss: 0xb9c48a,
  // Alliés, neutres, ennemis (`--plate-ally`, `--plate-neutral`, `--plate-enemy`).
  ally: 0x8fb4cf,
  neutral: 0xf1ebdd,
  enemy: 0xd98ba6,
  // Sur la terre ferme, qui est en papier, on retrouve les teintes du papier.
  /** La forêt : le vert-de-gris (`--verdigris`). */
  forest: 0x356b5e,
  /** L'eau douce, lac et rivière : le bleu de Prusse (`--prussian`). */
  water: 0x1d4f73,
} as const;

/** Mélange deux couleurs : `part` vaut 0 pour la première, 1 pour la seconde. */
export function blend(from: number, to: number, part: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * part) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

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
 * Les teintes de la cellule, tirées de la couleur de la créature : un écart de teinte, une
 * saturation et une lumière. L'icône du jeu (`scripts/make-icons.cjs`) les recopie, un test les
 * compare (ADR 0157).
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
