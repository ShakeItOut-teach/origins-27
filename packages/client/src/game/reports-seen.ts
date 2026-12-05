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

/** Le nombre de rapports arrivés après le dernier vu. */
export function freshReports(reports: readonly { readonly at: number }[], seen: number): number {
  return reports.filter((report) => report.at > seen).length;
}

/**
 * Des rapports nouveaux que la rubrique Rapports affiche (`reading`) deviennent lus : l'appareil
 * retient l'instant, rendu pour que la pastille s'efface. `null` quand rien ne change : on lit
 * ailleurs, ou il n'y a rien de neuf. Un appareil qui refuse d'écrire n'empêche pas la lecture.
 */
export function markReportsRead(
  storage: Shelf,
  read: { readonly reading: boolean; readonly fresh: number; readonly now: number },
): number | null {
  if (!read.reading || read.fresh === 0) return null;
  saveReportsSeen(storage, read.now);
  return read.now;
}

/** Les rapports nouveaux, lus dès que la rubrique Rapports les affiche. */
export function useNewReports(
  reports: readonly { readonly at: number }[],
  reading: boolean,
  now: number,
): number {
  const [seen, setSeen] = useState(() => readReportsSeen(window.localStorage));
  const fresh = freshReports(reports, seen);
  useEffect(() => {
    const read = markReportsRead(window.localStorage, { reading, fresh, now });
    if (read !== null) setSeen(read);
  }, [reading, fresh, now]);
  return fresh;
}
