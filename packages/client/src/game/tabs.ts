import type { PlayerState } from "@o27/core";
import type { Gesture, TextKey } from "@o27/data";
import { apexReady } from "./apexRace";
import { constructionIdleKept, researchIdleKept } from "./idle";
import { researchParts } from "./research";
import type { ResearchPart } from "./research";
import { fillText, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export const TABS = ["cell", "evolve", "map", "stories", "season", "alliance"] as const;
export type Tab = (typeof TABS)[number];

export const ALLIANCE_PARTS = ["news", "help", "techs", "shop", "politics", "chat"] as const;
export type AlliancePart = (typeof ALLIANCE_PARTS)[number];

/** Les rubriques de chaque onglet, dans l'ordre où on les montre. */
export interface Rubrics {
  readonly cell: "slide" | "chests" | "collection" | "stock";
  readonly evolve: ResearchPart;
  readonly map: "chart" | "events" | "calendar";
  readonly stories: "reports" | "defense" | "rivals";
  readonly season: "power" | "apex" | "gazette" | "species" | "contest" | "museum";
  readonly alliance: AlliancePart;
}
export type Rubric = Rubrics[Tab];

/** Ce qu'il faut savoir du joueur, en plus de son palier : il peut ne pas avoir d'alliance. */
export interface TabsContext {
  readonly tier: number;
  readonly inAlliance: boolean;
}

type Pairs = readonly (readonly [Rubric, boolean])[];
const open = (pairs: Pairs): Rubric[] =>
  pairs.filter(([, shown]) => shown).map(([rubric]) => rubric);

export const HOMES: Readonly<Record<Tab, Rubric>> = {
  cell: "slide",
  evolve: "cell",
  map: "chart",
  stories: "reports",
  season: "power",
  alliance: "news",
};

const INNER: readonly Rubric[] = ["chests", "collection", "stock", "events", "calendar"];

export function isInner(rubric: Rubric): boolean {
  return INNER.includes(rubric);
}

/** Les rubriques ouvertes d'un onglet. Aucune : l'onglet n'existe pas. */
export function rubricsOf<T extends Tab>(tab: T, context: TabsContext): Rubrics[T][];
export function rubricsOf(tab: Tab, { tier, inAlliance }: TabsContext): Rubric[] {
  const map = isVisible("map", tier);
  switch (tab) {
    case "cell":
      return open([
        ["slide", true],
        ["chests", isVisible("heroes", tier)],
        ["collection", isVisible("heroes", tier)],
        ["stock", isVisible("stock", tier)],
      ]);
    case "evolve":
      return researchParts(tier);
    case "map":
      return open([
        ["chart", map],
        ["events", map && isVisible("zoneEvents", tier)],
        ["calendar", map && isVisible("calendar", tier)],
      ]);
    case "stories":
      return isVisible("rivals", tier) ? ["reports", "defense", "rivals"] : [];
    case "season":
      return open([
        ["power", isVisible("ranking", tier)],
        ["apex", isVisible("apexRace", tier)],
        ["gazette", isVisible("gazette", tier)],
        ["species", isVisible("speciesSheet", tier)],
        ["contest", isVisible("contest", tier)],
        ["museum", isVisible("museum", tier)],
      ]);
    case "alliance":
      return isVisible("alliances", tier) && inAlliance ? [...ALLIANCE_PARTS] : [];
  }
}

export function barShown(place: Place, bar: readonly Tab[]): boolean {
  return !onSlide(place) || bar.length > 1;
}

export function pageRow(tab: Tab, context: TabsContext): readonly Rubric[] {
  const pages: readonly Rubric[] = rubricsOf(tab, context);
  const row = pages.filter((rubric) => !isInner(rubric));
  return row.length > 1 ? row : [];
}

/** Les onglets qui existent : ceux dont une page est ouverte. */
export function tabsOf(context: TabsContext): Tab[] {
  return TABS.filter((tab) => rubricsOf(tab, context).length > 0);
}

/** Où l'on est : un onglet, et la rubrique ouverte de cet onglet (aucune pour la lame seule). */
export interface Place {
  readonly tab: Tab;
  readonly rubric: Rubric | null;
}

/** La lame est-elle sous les yeux ? La cellule ouverte, sur sa lame (ADR 0134). */
export function onSlide(place: Place): boolean {
  return place.tab === "cell" && (place.rubric === null || place.rubric === "slide");
}

export function tabOfRubric(rubric: Rubric): Tab {
  const everything = { tier: Number.MAX_SAFE_INTEGER, inAlliance: true };
  return TABS.find((tab) => (rubricsOf(tab, everything) as Rubric[]).includes(rubric)) ?? "cell";
}

/**
 * La place réellement montrée. Un onglet qui n'existe pas (plus) ramène à la cellule ; une
 * rubrique absente de l'onglet laisse place à la première.
 */
export function settlePlace(wanted: Place, context: TabsContext): Place {
  if (!tabsOf(context).includes(wanted.tab))
    return { tab: "cell", rubric: firstOf("cell", context) };
  const rubrics: readonly Rubric[] = rubricsOf(wanted.tab, context);
  const rubric = rubrics.find((one) => one === wanted.rubric) ?? rubrics[0] ?? null;
  return { tab: wanted.tab, rubric };
}

function firstOf(tab: Tab, context: TabsContext): Rubric | null {
  return rubricsOf(tab, context)[0] ?? null;
}

/** La rubrique gardée par onglet : revenir dans un onglet rouvre celle qu'on y lisait. */
export type Memory = Partial<Record<Tab, Rubric>>;

export function placeIn(tab: Tab, memory: Memory, context: TabsContext): Place {
  return settlePlace({ tab, rubric: memory[tab] ?? null }, context);
}

const TAB_GESTURES: Readonly<Record<Tab, Gesture>> = {
  cell: "tabCell",
  evolve: "tabEvolve",
  map: "tabMap",
  stories: "tabRivals",
  season: "tabRanking",
  alliance: "tabAlliance",
};

const FORMER_TABS: ReadonlyMap<string, TextKey> = new Map([
  ["tabQuests", "tab.heroes"],
  ["rubQuests", "rub.quests"],
  ["rubTeam", "rub.team"],
  ["rubCompanion", "rub.companion"],
]);

/**
 * Le geste compté quand on ouvre une rubrique. La lame n'en a pas : l'ouvrir, c'est ouvrir la
 * cellule, déjà comptée par son onglet.
 */
const RUBRIC_GESTURES: Readonly<Record<Rubric, Gesture | null>> = {
  slide: null,
  chart: "rubChart",
  events: "rubEvents",
  calendar: "rubCalendar",
  cell: "rubCell",
  troops: "rubTroops",
  genes: "rubGenes",
  chests: "rubChests",
  collection: "rubCollection",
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

export function rubricGesture(rubric: Rubric): Gesture | null {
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
  const former = FORMER_TABS.get(gesture);
  if (former !== undefined) return former;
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
  const rubricGest = rubricGesture(place.rubric);
  if (rubricGest !== null) gestures.push(rubricGest);
  return { place, memory: { ...memory, [place.tab]: place.rubric }, gestures };
}

export function readsFeeds(place: Place, ocean: boolean): boolean {
  return place.tab === "alliance" || (ocean && place.tab === "stories");
}

/** Les rapports se lisent dans leur rubrique : l'ouvrir les marque comme lus. */
export function readsReports(place: Place): boolean {
  return place.tab === "stories" && place.rubric === "reports";
}

/**
 * Ce qui attend dans un onglet ou une rubrique : un nombre, et sa teinte. `alert` (corail) :
 * une menace, une tâche ; `reward` (or) : un coffre, une mutation à portée.
 */
export interface Waiting {
  readonly count: number;
  readonly tone: "alert" | "reward";
  /** Combien de ces attentes sont des files à l'arrêt (« rien ne tourne », QV-02). */
  readonly idle?: number;
}

/** Une file débloquée qui pourrait travailler et ne fait rien : une tâche, en corail. */
const IDLE: Waiting = { count: 1, tone: "alert", idle: 1 };

/** Ce que le jeu sait de ce qui attend le joueur, d'où viennent les pastilles. */
export interface WaitingFacts {
  /** Une mutation est à portée. */
  readonly mutationReady: boolean;
  /** Les tâches du jour finies, dont le coffre attend d'être pris. */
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
 * Ce qui attend, rubrique par rubrique (ADR 0062). Corail pour une menace ou une tâche, or pour
 * une récompense.
 */
export function rubricsWaiting(facts: WaitingFacts): Partial<Record<Rubric, Waiting>> {
  const found: Partial<Record<Rubric, Waiting>> = {};
  if (facts.mutationReady) found.genes = { count: 1, tone: "reward" };
  // Les coffres de héros à ouvrir et les tâches du jour à prendre (ADR 0139).
  const chests = facts.chestsReady + facts.state.heroes.chests;
  if (isVisible("heroes", facts.state.tier) && chests > 0) {
    found.chests = { count: chests, tone: "reward" };
  }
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

/**
 * Le nom d'un onglet ou d'une rubrique, lu à voix haute : avec ce qui l'attend, s'il y en a. Une
 * récompense se dit « à prendre », une tâche ou une menace « en attente » : la voix distingue ce
 * que la couleur distingue (G-57).
 */
export function waitingLabel(lang: Lang, name: string, waiting: Waiting | undefined): string {
  if (waiting === undefined || waiting.count <= 0) return name;
  const key = waiting.tone === "reward" ? "tabs.waitingReward" : "tabs.waiting";
  return fillText(translate(lang, key), { name, n: waiting.count });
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

export function tabsWaiting(
  rubrics: Partial<Record<Rubric, Waiting>>,
  context: TabsContext,
  state?: PlayerState,
): Partial<Record<Tab, Waiting>> {
  const found: Partial<Record<Tab, Waiting>> = {};
  if (state !== undefined && constructionIdleKept(state)) found.cell = IDLE;
  for (const tab of tabsOf(context)) {
    for (const rubric of rubricsOf(tab, context)) {
      const sum = addWaiting(found[tab], rubrics[rubric]);
      if (sum !== undefined) found[tab] = sum;
    }
  }
  return found;
}
