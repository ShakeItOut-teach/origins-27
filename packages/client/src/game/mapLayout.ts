/**
 * Où en est une sortie sur son trajet, de la cellule à sa cible : la façon d'avancer des filaments
 * de la goutte, reprise par les sorties de la coupe (`cutTrips.ts`). Ceci n'est que de
 * l'affichage : aucune règle du jeu ne dépend de ces positions.
 */

/**
 * Où en est un filament, de 0 (dans la cellule) à 1 (sur sa cible).
 * `arrivesAt` et `leavesAt` encadrent le temps passé sur place (nul pour une expédition).
 * Rappelé, il revient en accéléré depuis l'endroit où il se trouvait.
 */
export function filamentReach(
  trip: {
    readonly startedAt: number;
    readonly arrivesAt: number;
    readonly leavesAt: number;
    readonly returnsAt: number;
    readonly cancelled: boolean;
  },
  cancelSpeedup: number,
  now: number,
): number {
  const out = trip.arrivesAt - trip.startedAt;
  if (out <= 0) return 0;
  const remaining = Math.max(0, trip.returnsAt - now);
  if (trip.cancelled) return Math.max(0, Math.min(1, (remaining * cancelSpeedup) / out));
  if (now <= trip.startedAt) return 0;
  if (now < trip.arrivesAt) return (now - trip.startedAt) / out;
  if (now <= trip.leavesAt) return 1;
  const back = trip.returnsAt - trip.leavesAt;
  return back <= 0 ? 0 : Math.max(0, Math.min(1, remaining / back));
}
