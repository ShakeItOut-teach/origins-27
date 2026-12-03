/**
 * La mesure de la clôture de la saison (R-139, tâche A4 ; spécification fin de saison, partie
 * 13), pour un gardien : les parties à figer, figées et mises de côté, les mondes comptés, le
 * podium et les rangs de la saison. Que des totaux.
 */
import { isRecord, num } from "./read";

export interface ClosingStats {
  readonly toFreeze: number;
  readonly frozen: number;
  readonly setAside: number;
  readonly worlds: number;
  readonly countedWorlds: number;
  readonly podiumReady: boolean;
  readonly ranks: number;
}

/** Relit la mesure envoyée par le serveur ; `null` si elle manque. Un champ absent vaut zéro. */
export function readClosing(value: unknown): ClosingStats | null {
  if (!isRecord(value)) return null;
  return {
    toFreeze: num(value.aFiger),
    frozen: num(value.figees),
    setAside: num(value.deCote),
    worlds: num(value.mondes),
    countedWorlds: num(value.mondesComptes),
    podiumReady: value.podiumPret === true,
    ranks: num(value.rangs),
  };
}

/**
 * La clôture se montre-t-elle ? Pas avant que la première partie soit prise dans la file : tant
 * qu'aucun monde n'y est, qu'aucune partie n'est figée et que le podium n'est pas prêt, la
 * saison n'est pas encore fermée et il n'y a rien à suivre.
 */
export function closingStarted(closing: ClosingStats): boolean {
  return closing.worlds > 0 || closing.frozen > 0 || closing.podiumReady;
}
