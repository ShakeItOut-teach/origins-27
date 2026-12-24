import type { Report } from "@o27/core";
import { factIcons } from "./facts";
import type { FactIcon } from "./facts";
import type { JournalEntry } from "./journal";
import { harvestGroupHead, reportGains, reportHeadIcons, turnbackFact } from "./reportFacts";
import { spyFacts } from "./spyText";
import type { Lang } from "./text";

type HarvestEntry = Extract<JournalEntry, { kind: "harvests" }>;

/**
 * Le rapport qui fait les comptes d'un groupe de récoltes, à la date du plus récent : un seul pour la
 * ligne et pour sa légende, qui nomme ainsi les icônes que la ligne montre (G-60).
 */
export function groupTotal(group: HarvestEntry, latest: number): Report {
  const { sugar, bricks, proteins, lost } = group;
  return {
    at: latest,
    kind: "harvest",
    won: true,
    who: "",
    troops: 0,
    sugar,
    bricks,
    proteins,
    lost,
  };
}

/** Ce que montre une ligne, hors du camp d'en face : cela ne lit que ses rapports. */
function rowIcons(lang: Lang, entry: JournalEntry): (FactIcon | "level")[] {
  if (entry.kind === "harvests") {
    const total = groupTotal(entry, entry.reports[0]?.at ?? 0);
    return factIcons([harvestGroupHead(lang, entry.reports.length), ...reportGains(lang, total)]);
  }
  const report = entry.report;
  const why = turnbackFact(lang, report);
  return [
    ...reportHeadIcons(report),
    ...factIcons([
      ...reportGains(lang, report),
      ...(why === null ? [] : [why]),
      ...spyFacts(lang, report),
    ]),
  ];
}

/** Les icônes (et les niveaux) des lignes de la liste, sans l'état du joueur. */
export function journalIcons(lang: Lang, entries: readonly JournalEntry[]): (FactIcon | "level")[] {
  return entries.flatMap((entry) => rowIcons(lang, entry));
}
