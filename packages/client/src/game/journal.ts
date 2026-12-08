/** Les calculs du journal des rapports : ses onglets. */
import type { Report } from "@o27/core";

/** Les onglets du journal : tout, les combats, les récoltes. */
export type JournalTab = "all" | "fights" | "harvests";

export function inTab(tab: JournalTab, report: Report): boolean {
  if (tab === "all") return true;
  return tab === "harvests" ? report.kind === "harvest" : report.kind !== "harvest";
}
