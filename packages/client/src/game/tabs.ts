/**
 * Le jeu par onglets (ADR 0062) : sept onglets, chacun rangé en rubriques. Un onglet n'existe
 * qu'à partir du palier de sa première rubrique, une rubrique qu'à partir du sien : tout suit
 * la table de déblocage, rien n'est affiché en avance.
 */
import type { PlayerState } from "@o27/core";
import type { Gesture, TextKey } from "@o27/data";
import { apexReady } from "./apexRace";
import { constructionIdleKept, researchIdleKept } from "./idle";
import { researchParts } from "./research";
import type { ResearchPart } from "./research";
import { translate } from "./text";
import type { Lang } from "./text";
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

/** Le geste compté quand on ouvre un onglet (règle C-17) : un nom de la liste GESTURES. */
const TAB_GESTURES: Readonly<Record<Tab, Gesture>> = {
  cell: "tabCell",
  map: "tabMap",
  evolve: "tabEvolve",
  quests: "tabQuests",
  rivals: "tabRivals",
  ranking: "tabRanking",
  alliance: "tabAlliance",
};

/** Le geste compté quand on ouvre une rubrique. */
const RUBRIC_GESTURES: Readonly<Record<Rubric, Gesture>> = {
  chart: "rubChart",
  events: "rubEvents",
  calendar: "rubCalendar",
  cell: "rubCell",
  troops: "rubTroops",
  genes: "rubGenes",
  companion: "rubCompanion",
  quests: "rubQuests",
  stock: "rubStock",
  contest: "rubContest",
  rivals: "rubRivals",
  defense: "rubDefense",
  reports: "rubReports",
  power: "rubPower",
  gazette: "rubGazette",
  species: "rubSpecies",
  apex: "rubApex",
  museum: "rubMuseum",
  news: "rubNews",
  help: "rubHelp",
  techs: "rubTechs",
  shop: "rubShop",
  politics: "rubPolitics",
  chat: "rubChat",
};

export function tabGesture(tab: Tab): Gesture {
  return TAB_GESTURES[tab];
}

export function rubricGesture(rubric: Rubric): Gesture {
  return RUBRIC_GESTURES[rubric];
}

/** Toutes les rubriques, comme à un palier sans fin dans une alliance. */
const ALL_RUBRICS: readonly Rubric[] = TABS.flatMap((tab) =>
  rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true }),
);

/** Le nom d'un geste d'onglet ou de rubrique, pour l'écran des statistiques ; `null` sinon. */
export function gestureName(gesture: string): TextKey | null {
  const tab = TABS.find((one) => TAB_GESTURES[one] === gesture);
  if (tab !== undefined) return `tab.${tab}`;
  const rubric = ALL_RUBRICS.find((one) => RUBRIC_GESTURES[one] === gesture);
  return rubric === undefined ? null : `rub.${rubric}`;
}

/** Un pas d'un onglet à l'autre : où l'on arrive, ce que les onglets retiennent, les gestes. */
export interface Move {
  readonly place: Place;
  readonly memory: Memory;
  readonly gestures: readonly Gesture[];
}

/**
 * Ouvre un onglet, à la rubrique voulue ou à celle qu'on y lisait. Un geste n'est compté que
 * s'il change ce qu'on voit (règle C-17) : rouvrir l'onglet ouvert ne compte pas.
 */
export function moveTo(
  from: Place,
  memory: Memory,
  wanted: { readonly tab: Tab; readonly rubric?: Rubric | undefined },
  context: TabsContext,
): Move {
  const place =
    wanted.rubric === undefined
      ? placeIn(wanted.tab, memory, context)
      : settlePlace({ tab: wanted.tab, rubric: wanted.rubric }, context);
  const gestures: Gesture[] = [];
  if (place.tab !== from.tab) gestures.push(tabGesture(place.tab));
  if (place.rubric === null || (place.tab === from.tab && place.rubric === from.rubric)) {
    return { place, memory, gestures };
  }
  gestures.push(rubricGesture(place.rubric));
  return { place, memory: { ...memory, [place.tab]: place.rubric }, gestures };
}

/** Les rapports se lisent dans leur rubrique : l'ouvrir les marque comme lus. */
export function readsReports(place: Place): boolean {
  return place.tab === "rivals" && place.rubric === "reports";
}

/**
 * Ce qui attend dans un onglet ou une rubrique : un nombre, et sa teinte. `alert` (garance) :
 * une menace, une tâche ; `reward` (gomme-gutte) : un coffre, une mutation à portée.
 */
export interface Waiting {
  readonly count: number;
  readonly tone: "alert" | "reward";
  /** Combien de ces attentes sont des files à l'arrêt (« rien ne tourne », QV-02). */
  readonly idle?: number;
}

/** Une file débloquée qui pourrait travailler et ne fait rien : une tâche, en garance. */
const IDLE: Waiting = { count: 1, tone: "alert", idle: 1 };

/** Ce que le jeu sait de ce qui attend le joueur, d'où viennent les pastilles. */
export interface WaitingFacts {
  /** Une mutation est à portée. */
  readonly mutationReady: boolean;
  readonly chestsReady: number;
  /** Les objets arrivés au stock depuis la dernière visite. */
  readonly stockFresh: number;
  /** Une attaque est annoncée. */
  readonly attacked: boolean;
  readonly newReports: number;
  /** Le cadeau du jour et l'aide aux alliés qui restent à faire. */
  readonly allianceToDo: number;
  /**
   * Le joueur : la sortie des eaux possible maintenant, prix compris, et l'évolution à l'arrêt
   * (« rien ne tourne », QV-02).
   */
  readonly state: PlayerState;
}

/**
 * Ce qui attend, rubrique par rubrique (ADR 0062). Garance pour une menace ou une tâche,
 * gomme-gutte pour une récompense.
 */
export function rubricsWaiting(facts: WaitingFacts): Partial<Record<Rubric, Waiting>> {
  const found: Partial<Record<Rubric, Waiting>> = {};
  if (facts.mutationReady) found.genes = { count: 1, tone: "reward" };
  if (facts.chestsReady > 0) found.quests = { count: facts.chestsReady, tone: "reward" };
  if (facts.stockFresh > 0) found.stock = { count: facts.stockFresh, tone: "alert" };
  if (facts.attacked) found.defense = { count: 1, tone: "alert" };
  if (facts.newReports > 0) found.reports = { count: facts.newReports, tone: "alert" };
  if (facts.allianceToDo > 0) found.help = { count: facts.allianceToDo, tone: "alert" };
  const { state } = facts;
  // La course à l'APEX ne réclame le joueur que quand il peut partir maintenant : ni la zone, ni
  // un organite sous le niveau, ni une sortie lancée, ni le prix ne le retiennent (BP-04).
  if (isVisible("apexRace", state.tier) && apexReady(state)) {
    found.apex = { count: 1, tone: "reward" };
  }
  if (researchIdleKept(state)) found.cell = IDLE;
  return found;
}

/** Les files à l'arrêt montrées par les pastilles, tous onglets réunis (QV-02). */
export function idleCount(waiting: Partial<Record<Tab, Waiting>>): number {
  return Object.values(waiting).reduce((sum, wait) => sum + (wait.idle ?? 0), 0);
}

/**
 * Le geste à compter quand ce nombre change pendant la visite : « vue » quand une pastille
 * « rien ne tourne » s'allume, « éteinte » quand elle s'en va (C-17).
 */
export function idleGesture(
  before: number,
  now: number,
): { readonly gesture: "queueIdleSeen" | "queueIdleFix"; readonly count: number } | null {
  if (now > before) return { gesture: "queueIdleSeen", count: now - before };
  if (now < before) return { gesture: "queueIdleFix", count: before - now };
  return null;
}

/** Au-delà, une pastille dit « 99 » : elle reste petite, le compte exact est dans la page. */
export const BADGE_MAX = 99;

export function badgeNumber(count: number): number {
  return Math.min(count, BADGE_MAX);
}

/** Le nom d'un onglet ou d'une rubrique, lu à voix haute : avec ce qui l'attend, s'il y en a. */
export function waitingLabel(lang: Lang, name: string, waiting: Waiting | undefined): string {
  if (waiting === undefined || waiting.count <= 0) return name;
  return translate(lang, "tabs.waiting")
    .replace("{name}", name)
    .replace("{n}", String(waiting.count));
}

/** Ajoute deux attentes : l'alerte l'emporte sur la récompense. */
export function addWaiting(a: Waiting | undefined, b: Waiting | undefined): Waiting | undefined {
  if (a === undefined || a.count <= 0) return b !== undefined && b.count > 0 ? b : undefined;
  if (b === undefined || b.count <= 0) return a;
  const idle = (a.idle ?? 0) + (b.idle ?? 0);
  return {
    count: a.count + b.count,
    tone: a.tone === "alert" || b.tone === "alert" ? "alert" : "reward",
    ...(idle > 0 ? { idle } : {}),
  };
}

/**
 * Ce qui attend dans chaque onglet : la somme de ce qui attend dans ses rubriques. La Cellule n'a
 * pas de rubrique : elle porte le chantier à l'arrêt (« rien ne tourne », QV-02).
 */
export function tabsWaiting(
  rubrics: Partial<Record<Rubric, Waiting>>,
  context: TabsContext,
  state?: PlayerState,
): Partial<Record<Tab, Waiting>> {
  const found: Partial<Record<Tab, Waiting>> = {};
  if (state !== undefined && constructionIdleKept(state)) found.cell = IDLE;
  for (const tab of tabsOf(context)) {
    let sum: Waiting | undefined;
    for (const rubric of rubricsOf(tab, context)) sum = addWaiting(sum, rubrics[rubric]);
    if (sum !== undefined) found[tab] = sum;
  }
  return found;
}
