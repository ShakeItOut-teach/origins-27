/**
 * Le dessin de l'arbre de recherche : où tombent les graduations d'un médaillon, et les
 * courbes qui relient chaque branche au tronc. Des nombres seulement, sans règle de jeu.
 */

/** Le médaillon se dessine dans un carré de 48 : son centre, son cercle, ses graduations. */
export const MEDALLION = { size: 48, center: 24, radius: 19, tickIn: 14.6, tickOut: 17.4 } as const;

export interface Tick {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  /** Une graduation pleine : un niveau déjà atteint. */
  readonly done: boolean;
}

const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * Le cercle gradué d'un médaillon : une graduation par niveau, la première en haut, dans le
 * sens des aiguilles d'une montre. Les niveaux atteints sont pleins. Un seul niveau (un gène) :
 * pas de graduation.
 */
export function medallionTicks(level: number, max: number): Tick[] {
  if (max <= 1) return [];
  const { center, tickIn, tickOut } = MEDALLION;
  return Array.from({ length: max }, (_, index) => {
    const angle = (index / max) * 2 * Math.PI - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x1: round(center + cos * tickIn),
      y1: round(center + sin * tickIn),
      x2: round(center + cos * tickOut),
      y2: round(center + sin * tickOut),
      done: index < level,
    };
  });
}

/** La fourche se dessine sur 100 de large et `FORK_HEIGHT` de haut, étirée à la largeur. */
export const FORK_HEIGHT = 24;

/**
 * Les courbes de la fourche : de la base de chaque branche (au milieu de sa colonne) jusqu'au
 * tronc, au milieu. Une seule branche : un trait droit.
 */
export function forkPaths(branches: number): string[] {
  const h = FORK_HEIGHT;
  return Array.from({ length: branches }, (_, index) => {
    const x = round(((index + 0.5) * 100) / branches);
    return `M${String(x)} 0C${String(x)} ${String(h * 0.55)} 50 ${String(h * 0.45)} 50 ${String(h)}`;
  });
}

/**
 * La forme de l'arbre selon son nombre de branches : une seule pousse en quinconce de part et
 * d'autre de la tige ; quatre ou plus se serrent pour tenir à 375 px de large.
 */
export function treeForm(branches: number): "single" | "spread" | "crowded" {
  if (branches <= 1) return "single";
  return branches >= 4 ? "crowded" : "spread";
}
