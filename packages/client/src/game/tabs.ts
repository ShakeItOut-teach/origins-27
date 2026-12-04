/**
 * Le jeu par onglets (ADR 0062) : sept onglets, chacun rangé en rubriques. Un onglet n'existe
 * qu'à partir du palier de sa première rubrique, une rubrique qu'à partir du sien : tout suit
 * la table de déblocage, rien n'est affiché en avance.
 */
import type { Gesture, GuideTarget } from "@o27/data";
import { researchParts } from "./research";
import type { ResearchPart } from "./research";
import { isVisible } from "./unlock";

export const TABS = ["cell", "map", "evolve", "quests", "rivals", "ranking", "alliance"] as const;
export type Tab = (typeof TABS)[number];

/** Les rubriques de chaque onglet, dans l'ordre où on les montre. */
export interface Rubrics {
  readonly cell: never;
  readonly map: "chart" | "events" | "calendar";
  readonly evolve: ResearchPart;
  readonly quests: "quests" | "stock" | "contest";
  readonly rivals: "rivals" | "defense" | "reports";
  readonly ranking: "power" | "gazette" | "species" | "apex" | "museum";
  readonly alliance: "news" | "help" | "techs" | "shop" | "politics" | "chat";
}
export type Rubric = Rubrics[Tab];

/** Ce qu'il faut savoir du joueur, en plus de son palier : il peut ne pas avoir d'alliance. */
export interface TabsContext {
  readonly tier: number;
  readonly inAlliance: boolean;
}

/** Les rubriques ouvertes d'un onglet. Aucune : l'onglet n'existe pas. */
export function rubricsOf<T extends Tab>(tab: T, context: TabsContext): Rubrics[T][];
export function rubricsOf(tab: Tab, { tier, inAlliance }: TabsContext): Rubric[] {
  const open = (pairs: readonly (readonly [Rubric, boolean])[]): Rubric[] =>
    pairs.filter(([, shown]) => shown).map(([rubric]) => rubric);
  switch (tab) {
    case "cell":
      return [];
    case "map":
      return open([
        ["chart", isVisible("map", tier)],
        ["events", isVisible("map", tier) && isVisible("zoneEvents", tier)],
        ["calendar", isVisible("map", tier) && isVisible("calendar", tier)],
      ]);
    case "evolve":
      return researchParts(tier);
    case "quests":
      return open([
        ["quests", isVisible("dailyQuests", tier)],
        ["stock", isVisible("stock", tier)],
        ["contest", isVisible("contest", tier)],
      ]);
    case "rivals":
      return isVisible("rivals", tier) ? ["rivals", "defense", "reports"] : [];
    case "ranking":
      return open([
        ["power", isVisible("ranking", tier)],
        ["gazette", isVisible("gazette", tier)],
        ["species", isVisible("speciesSheet", tier)],
        ["apex", isVisible("apexRace", tier)],
        ["museum", isVisible("museum", tier)],
      ]);
    case "alliance":
      return isVisible("alliances", tier) && inAlliance
        ? ["news", "help", "techs", "shop", "politics", "chat"]
        : [];
  }
}

/** Les onglets qui existent : la cellule toujours, en premier ; les autres avec leurs rubriques. */
export function tabsOf(context: TabsContext): Tab[] {
  return TABS.filter((tab) => tab === "cell" || rubricsOf(tab, context).length > 0);
}

/** Où l'on est : un onglet, et la rubrique ouverte de cet onglet (aucune pour la cellule). */
export interface Place {
  readonly tab: Tab;
  readonly rubric: Rubric | null;
}

/**
 * La place réellement montrée. Un onglet qui n'existe pas (plus) ramène à la cellule ; une
 * rubrique absente de l'onglet laisse place à la première.
 */
export function settlePlace(wanted: Place, context: TabsContext): Place {
  if (!tabsOf(context).includes(wanted.tab)) return { tab: "cell", rubric: null };
  const rubrics: readonly Rubric[] = rubricsOf(wanted.tab, context);
  const rubric = rubrics.find((one) => one === wanted.rubric) ?? rubrics[0] ?? null;
  return { tab: wanted.tab, rubric };
}

/** La rubrique gardée par onglet : revenir dans un onglet rouvre celle qu'on y lisait. */
export type Memory = Partial<Record<Tab, Rubric>>;

export function placeIn(tab: Tab, memory: Memory, context: TabsContext): Place {
  return settlePlace({ tab, rubric: memory[tab] ?? null }, context);
}

const capital = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

/** Le geste compté quand on ouvre un onglet (règle C-17). */
export function tabGesture(tab: Tab): Gesture {
  return `tab${capital(tab)}` as Gesture;
}

/** Le geste compté quand on ouvre une rubrique. */
export function rubricGesture(rubric: Rubric): Gesture {
  return `rub${capital(rubric)}` as Gesture;
}

/**
 * Où le guide des nouveautés emmène le joueur (« Me montrer »). `null` : ce n'est pas un
 * onglet (un organite de la cellule, la fiche de la crise).
 */
const GUIDE_PLACES: Readonly<Record<GuideTarget, Place | null>> = {
  cell: { tab: "cell", rubric: null },
  map: { tab: "map", rubric: "chart" },
  events: { tab: "map", rubric: "events" },
  calendar: { tab: "map", rubric: "calendar" },
  rivals: { tab: "rivals", rubric: "rivals" },
  journal: { tab: "rivals", rubric: "reports" },
  quests: { tab: "quests", rubric: "quests" },
  contest: { tab: "quests", rubric: "contest" },
  ranking: { tab: "ranking", rubric: "power" },
  gazette: { tab: "ranking", rubric: "gazette" },
  species: { tab: "ranking", rubric: "species" },
  apex: { tab: "ranking", rubric: "apex" },
  museum: { tab: "ranking", rubric: "museum" },
  alliance: { tab: "alliance", rubric: "help" },
  "research:cell": { tab: "evolve", rubric: "cell" },
  "research:troops": { tab: "evolve", rubric: "troops" },
  "research:genes": { tab: "evolve", rubric: "genes" },
  "research:companion": { tab: "evolve", rubric: "companion" },
  crisis: null,
  nucleus: null,
  nursery: null,
  receptor: null,
  wall: null,
};

export function guidePlace(target: GuideTarget): Place | null {
  return GUIDE_PLACES[target];
}

/**
 * Ce qui attend dans un onglet ou une rubrique : un nombre, et sa teinte. `alert` (garance) :
 * une menace, une tâche ; `reward` (gomme-gutte) : un coffre, une mutation à portée.
 */
export interface Waiting {
  readonly count: number;
  readonly tone: "alert" | "reward";
}

/** Ajoute deux attentes : l'alerte l'emporte sur la récompense. */
export function addWaiting(a: Waiting | undefined, b: Waiting | undefined): Waiting | undefined {
  if (a === undefined || a.count <= 0) return b !== undefined && b.count > 0 ? b : undefined;
  if (b === undefined || b.count <= 0) return a;
  return {
    count: a.count + b.count,
    tone: a.tone === "alert" || b.tone === "alert" ? "alert" : "reward",
  };
}

/** Ce qui attend dans chaque onglet : la somme de ce qui attend dans ses rubriques. */
export function tabsWaiting(
  rubrics: Partial<Record<Rubric, Waiting>>,
  context: TabsContext,
): Partial<Record<Tab, Waiting>> {
  const found: Partial<Record<Tab, Waiting>> = {};
  for (const tab of tabsOf(context)) {
    let sum: Waiting | undefined;
    for (const rubric of rubricsOf(tab, context)) sum = addWaiting(sum, rubrics[rubric]);
    if (sum !== undefined) found[tab] = sum;
  }
  return found;
}
