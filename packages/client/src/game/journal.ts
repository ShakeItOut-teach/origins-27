/**
 * Les calculs du journal des rapports : ses onglets, et le lot 2 du confort de jeu (ADR 0082) —
 * les récoltes à la suite réunies (QV-04), les rapports d'un seul rival (QV-05) et la force qui
 * manquait après une défaite (QV-06).
 */
import { battleAdvice } from "@o27/core";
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

/** Le rival d'un rapport, s'il en a un : attaque donnée, reçue ou renforts. */
export function foeOf(report: Report): string | null {
  const withRival = report.kind === "raid" || report.kind === "defense" || report.kind === "escort";
  return withRival && report.who !== "" ? report.who : null;
}

/** Les rapports échangés avec ce rival seulement. */
export function foeReports(reports: readonly Report[], foe: string): Report[] {
  return reports.filter((report) => foeOf(report) === foe);
}

/**
 * La force qui manquait pour gagner une attaque ou une chasse perdue, telle que le moteur la
 * compte (pas de hasard : l'attaquant doit dépasser la garde). `null` sans détail du combat.
 */
export function missingForce(report: Report): number | null {
  const battle = report.battle;
  if (report.won || battle === undefined || battle.mine !== "attacker") return null;
  if (report.kind !== "raid" && report.kind !== "hunt") return null;
  return battleAdvice(battle).missing;
}
