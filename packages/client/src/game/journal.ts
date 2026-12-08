/**
 * Les calculs du journal des rapports : ses onglets, et les récoltes à la suite réunies (QV-04,
 * lot 2 du confort de jeu, ADR 0082).
 */
import type { Report } from "@o27/core";

/** Les onglets du journal : tout, les combats, les récoltes. */
export type JournalTab = "all" | "fights" | "harvests";

export function inTab(tab: JournalTab, report: Report): boolean {
  if (tab === "all") return true;
  return tab === "harvests" ? report.kind === "harvest" : report.kind !== "harvest";
}

export type JournalEntry =
  | { readonly kind: "one"; readonly report: Report }
  | {
      readonly kind: "harvests";
      readonly reports: readonly Report[];
      readonly sugar: number;
      readonly bricks: number;
      readonly proteins: number;
      readonly lost: number;
    };

/** Réunit les récoltes rentrées à la suite (deux ou plus) en une ligne ; le reste un par un. */
export function groupHarvests(reports: readonly Report[]): JournalEntry[] {
  const entries: JournalEntry[] = [];
  let run: Report[] = [];
  const close = (): void => {
    if (run.length === 1 && run[0] !== undefined) entries.push({ kind: "one", report: run[0] });
    if (run.length > 1) {
      const sum = (pick: (report: Report) => number): number =>
        run.reduce((total, report) => total + pick(report), 0);
      entries.push({
        kind: "harvests",
        reports: run,
        sugar: sum((r) => r.sugar),
        bricks: sum((r) => r.bricks),
        proteins: sum((r) => r.proteins),
        lost: sum((r) => r.lost),
      });
    }
    run = [];
  };
  for (const report of reports) {
    if (report.kind === "harvest") {
      run.push(report);
      continue;
    }
    close();
    entries.push({ kind: "one", report });
  }
  close();
  return entries;
}
