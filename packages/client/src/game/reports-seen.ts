/**
 * Ce que l'appareil retient des rapports lus : l'instant du dernier rapport vu. Les suivants
 * sont « nouveaux » et la rubrique Rapports le signale (ADR 0062). Un stockage absent, bloqué,
 * plein ou abîmé ne casse rien : on repart de zéro, ou on oublie simplement d'écrire.
 */
import { useEffect, useState } from "react";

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

/**
 * Les rapports arrivés depuis le dernier vu. Quand la rubrique Rapports les affiche
 * (`reading`), ils sont lus : l'appareil retient l'instant, la pastille s'efface.
 */
export function useNewReports(
  reports: readonly { readonly at: number }[],
  reading: boolean,
  now: number,
): number {
  const [seen, setSeen] = useState(() => readReportsSeen(window.localStorage));
  const fresh = reports.filter((report) => report.at > seen).length;
  useEffect(() => {
    if (!reading || fresh === 0) return;
    setSeen(now);
    saveReportsSeen(window.localStorage, now);
  }, [reading, fresh, now]);
  return fresh;
}
