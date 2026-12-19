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

/**
 * Le dernier vu, une fois lus les rapports montrés ailleurs (une carte de combat) : il avance sur
 * les rapports neufs montrés qui se suivent, du plus ancien au plus récent, et s'arrête au premier
 * qui ne l'a pas été. La pastille de Rapports ne dit donc jamais « nouveau » d'un combat déjà lu,
 * ni « lu » d'un rapport jamais montré.
 */
export function readThrough<T extends { readonly at: number }>(
  reports: readonly T[],
  seen: number,
  shown: (report: T) => boolean,
): number {
  const fresh = reports.filter((report) => report.at > seen).sort((a, b) => a.at - b.at);
  let through = seen;
  for (const report of fresh) {
    if (!shown(report)) break;
    through = report.at;
  }
  return through;
}

/** Ce que la page des Récits retient à son ouverture : le dernier vu d'avant cette visite. */
export interface ReportsOpening {
  readonly reading: boolean;
  readonly before: number;
}

/**
 * Le dernier vu d'avant la visite : figé à l'instant où la page des Récits s'ouvre, avant que
 * l'ouverture ne marque tout comme lu. Ainsi la page, même chargée à la demande (F-15), sait encore
 * ce qui était nouveau (ADR 0144). Rendu tel quel tant que la page reste ouverte ou fermée.
 */
export function reportsOpening(
  previous: ReportsOpening,
  reading: boolean,
  seen: number,
): ReportsOpening {
  return previous.reading === reading ? previous : { reading, before: seen };
}

/**
 * Les rapports nouveaux, lus dès que la rubrique Rapports les affiche, ou qu'une carte de combat
 * les a montrés (`shown`) ; et le dernier vu d'avant l'ouverture de la page (`before`).
 */
export function useNewReports<T extends { readonly at: number }>(
  reports: readonly T[],
  read: { readonly reading: boolean; readonly now: number; readonly shown: (report: T) => boolean },
): { readonly fresh: number; readonly before: number } {
  const [seen, setSeen] = useState(() => readReportsSeen(window.localStorage));
  const [opening, setOpening] = useState<ReportsOpening>({ reading: read.reading, before: seen });
  // Au rendu même, avant que l'effet ne marque tout comme lu : le motif « ajuster l'état ».
  const next = reportsOpening(opening, read.reading, seen);
  if (next !== opening) setOpening(next);
  const fresh = freshReports(reports, seen);
  const { reading, now, shown } = read;
  const through = readThrough(reports, seen, shown);
  useEffect(() => {
    const marked = markReportsRead(window.localStorage, { reading, fresh, now });
    if (marked !== null) setSeen(marked);
    else if (through > seen) {
      // Comme dans la rubrique : un appareil qui refuse d'écrire n'empêche pas la lecture.
      saveReportsSeen(window.localStorage, through);
      setSeen(through);
    }
  }, [reading, fresh, now, through, seen]);
  return { fresh, before: next.before };
}
