/**
 * Ce que l'appareil retient des rapports lus : l'instant du dernier rapport vu. Les suivants
 * sont « nouveaux » et la rubrique Rapports le signale (ADR 0062). Un stockage absent, bloqué,
 * plein ou abîmé ne casse rien : on repart de zéro, ou on oublie simplement d'écrire.
 */
type Shelf = Pick<Storage, "getItem" | "setItem">;

export const REPORTS_SEEN_KEY = "o27.rapports.vus";

/** L'instant du dernier rapport vu ; 0 si rien n'est gardé ou si la valeur est abîmée. */
export function readReportsSeen(storage: Shelf): number {
  try {
    const seen = Number(storage.getItem(REPORTS_SEEN_KEY));
    return Number.isFinite(seen) && seen > 0 ? seen : 0;
  } catch {
    return 0;
  }
}

/** Garde l'instant du dernier rapport vu ; `false` si l'appareil refuse d'écrire. */
export function saveReportsSeen(storage: Shelf, seen: number): boolean {
  try {
    storage.setItem(REPORTS_SEEN_KEY, String(seen));
    return true;
  } catch {
    return false;
  }
}
