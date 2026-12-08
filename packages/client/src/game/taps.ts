/**
 * Les touchers de la cellule, tels que les compteurs les montrent : ce qu'ils ont rapporté
 * s'ajoute au gain par minute tant qu'on touche.
 */

/** Les touchers comptent dans la production affichée tant qu'on touche ; 10 s sans toucher, on repart de zéro. */
export const TAP_IDLE_MS = 10_000;
/** Le chiffre reste en gras tant qu'on touche (un toucher de moins de deux secondes). */
export const TAP_BOLD_MS = 2_000;

/** Un toucher de la cellule : quand (l'heure de l'appareil), et ce qu'il a rapporté. */
export interface Tap {
  readonly at: number;
  readonly gained: number;
}

/** Ce que les touchers récents ont rapporté, l'heure du dernier, et si l'on touche encore. */
export function recentTaps(
  taps: readonly Tap[],
  wall: number,
): { readonly gained: number; readonly last: number; readonly tapping: boolean } {
  const last = taps.at(-1)?.at ?? 0;
  if (taps.length === 0 || wall - last > TAP_IDLE_MS) return { gained: 0, last: 0, tapping: false };
  const gained = taps.reduce((sum, entry) => sum + entry.gained, 0);
  return { gained, last, tapping: wall - last < TAP_BOLD_MS };
}

/** Le gain par minute affiché : la production (par milliseconde) et les touchers récents. */
export function perMinute(perMs: number, tapped: number): number {
  return perMs * 60_000 + tapped;
}
