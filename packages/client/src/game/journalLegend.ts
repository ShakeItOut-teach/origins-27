import { crowdStamp } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { factIcons } from "./facts";
import type { FactIcon } from "./facts";
import type { JournalEntry } from "./journal";
import { harvestGroupHead, reportGains, reportHeadIcons, turnbackFact } from "./reportFacts";
import { isFight } from "./reportText";
import { spyFacts } from "./spyText";
import { battleFoe, foeRelation, relationsIn } from "./battleFoe";
import type { FoeRelation } from "./battleFoe";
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

function campRelation(state: PlayerState, entry: JournalEntry): FoeRelation | null {
  if (entry.kind === "harvests" || !isFight(entry.report)) return null;
  return foeRelation(battleFoe(state, entry.report));
}

const keptRelations = new WeakMap<
  object,
  { readonly key: string; readonly relations: readonly FoeRelation[] }
>();

export function journalRelations(
  state: PlayerState,
  entries: readonly JournalEntry[],
): readonly FoeRelation[] {
  const key = `${crowdStamp(state)}|${String(state.worldSeed)}|${String(state.slot)}`;
  const kept = keptRelations.get(entries);
  if (kept?.key === key) return kept.relations;
  const relations = relationsIn(entries.map((entry) => campRelation(state, entry)));
  keptRelations.set(entries, { key, relations });
  return relations;
}
