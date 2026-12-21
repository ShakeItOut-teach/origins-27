/**
 * Ce que nomme la légende du « ? » des Récits (ADR 0144, G-60) : chaque icône que montrent les
 * lignes de la liste, et la forme du camp d'en face (G-57). Elle se calcule à l'ouverture et ne
 * se refait qu'avec les lignes, ou quand la foule change le camp d'un rival (règles F-16, F-17).
 */
import { crowdStamp } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { factIcons, sideShape } from "./facts";
import type { FactIcon } from "./facts";
import type { JournalEntry } from "./journal";
import { harvestGroupHead, reportGains, reportHeadIcons, turnbackFact } from "./reportFacts";
import { hasBattle } from "./reportText";
import { spyFacts } from "./spyText";
import { storyFoe } from "./story";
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

/**
 * La forme du camp d'en face d'un combat, posée sur son portrait, celle de la carte (G-57) : la
 * légende la nomme. Plus d'icône au trait (le propriétaire, 21/12/2026, ADR 0152).
 */
function campIcon(state: PlayerState, entry: JournalEntry): FactIcon[] {
  if (entry.kind === "harvests" || !hasBattle(entry.report)) return [];
  return [sideShape(storyFoe(state, entry.report, entry.report.battle).camp)];
}

/** Les camps gardés pour chaque liste, avec la foule et le monde qu'ils ont lus. */
const keptCamps = new WeakMap<object, { readonly key: string; readonly icons: FactIcon[] }>();

/**
 * Les formes de camp des combats d'une liste. Le camp d'un rival dépend de la foule et du monde
 * (`rivalFace`) : la même liste rend le même tableau tant qu'ils ne changent pas, d'un tic à
 * l'autre ; une foule qui change le camp d'un rival en rend un nouveau.
 */
export function journalCamps(state: PlayerState, entries: readonly JournalEntry[]): FactIcon[] {
  const key = `${crowdStamp(state)}|${String(state.worldSeed)}|${String(state.slot)}`;
  const kept = keptCamps.get(entries);
  if (kept?.key === key) return kept.icons;
  const icons = entries.flatMap((entry) => campIcon(state, entry));
  keptCamps.set(entries, { key, icons });
  return icons;
}
