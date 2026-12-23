/**
 * Les jetons de `theme/tokens.css` vus du code : leur nom, et leur valeur lue dans la page. Aucune
 * valeur n'est écrite ici (G-50, G-59).
 */

/** Un jeton de couleur de `theme/tokens.css`, par son nom (`--cut-water-4`). */
export type ColorToken = `--${string}`;

/** L'eau d'une zone, par son jeton : `--cut-water-0` au fond, la terre ferme tout en haut. */
export function waterToken(zone: number): ColorToken {
  return `--cut-water-${String(zone)}`;
}

/** La valeur d'un jeton, lue sur la racine de la page, telle que le navigateur la rend. */
export function tokenValue(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name);
}

export function tokenMs(name: string): number {
  const seconds = Number.parseFloat(tokenValue(name));
  return Number.isFinite(seconds) ? seconds * 1000 : 0;
}
