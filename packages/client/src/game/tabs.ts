/**
 * Le jeu par onglets : cinq onglets (ADR 0134, qui remplace les sept de l'ADR 0062), chacun rangé
 * en rubriques. Un onglet n'existe qu'à partir du palier de sa première rubrique, une rubrique
 * qu'à partir du sien : tout suit la table de déblocage, rien n'est affiché en avance.
 *
 * Plus de rangée de rubriques sous l'en-tête (ADR 0138) : chaque onglet s'ouvre sur sa page
 * d'arrivée (`HOMES`) ; les autres rubriques sont des portes, toutes rangées dans Plus, et l'organite
 * qui les abrite y mène aussi (ADR 0125).
 */
import type { PlayerState } from "@o27/core";
import type { Gesture, TextKey } from "@o27/data";
import { apexReady } from "./apexRace";
import { constructionIdleKept, researchIdleKept } from "./idle";
import { researchParts } from "./research";
import type { ResearchPart } from "./research";
import { fillText, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export const TABS = ["cell", "map", "heroes", "stories", "more"] as const;
export type Tab = (typeof TABS)[number];

/** Les rubriques de l'alliance : six portes de Plus, sous le titre « Alliance » (ADR 0138). */
export const ALLIANCE_PARTS = ["news", "help", "techs", "shop", "politics", "chat"] as const;
export type AlliancePart = (typeof ALLIANCE_PARTS)[number];

/** Les rubriques de chaque onglet, dans l'ordre où on les montre. */
export interface Rubrics {
  /** La lame (la cellule et ses organites), puis ce qui la fait évoluer (ADR 0134). */
  readonly cell: "slide" | Exclude<ResearchPart, "companion">;
  readonly map: "chart" | "rivals" | "events" | "calendar";
  /**
   * Les héros (ADR 0139) : la page d'arrivée (l'équipe en tête, les coffres et les quêtes du jour
   * dessous), la collection qui s'ouvre depuis elle, le compagnon et le stock.
   */
  readonly heroes: "chests" | "collection" | "companion" | "stock";
  readonly stories: "reports" | "defense";
  readonly more:
    "hub" | "power" | "gazette" | "species" | "apex" | "museum" | "contest" | AlliancePart;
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

/**
 * La cellule : la lame seule, sans rangée, tant que rien ne la fait évoluer ; ensuite la lame
 * d'abord, puis les évolutions, les cellules filles et les gènes (ADR 0134).
 */
function cellRubrics(tier: number): Rubric[] {
  const research = researchParts(tier).filter((part) => part !== "companion");
  return research.length === 0 ? [] : ["slide", ...research];
}

/**
 * La page où mène chaque onglet, toujours la même (ADR 0138) : la lame, la carte, les quêtes du jour
 * (rangées dans les Coffres des héros, ADR 0139), les rapports, et dans Plus, ses portes.
 */
export const HOMES: Readonly<Record<Tab, Rubric>> = {
  cell: "slide",
  map: "chart",
  heroes: "chests",
  stories: "reports",
  more: "hub",
};

/** Une page d'arrivée d'onglet, ou une porte de Plus ? */
export function isHome(rubric: Rubric): boolean {
  return TABS.some((tab) => HOMES[tab] === rubric);
}

/**
 * Les pages qui s'ouvrent depuis la page d'arrivée de leur onglet, et nulle part ailleurs : la
 * collection des héros, touchée sous l'équipe (ADR 0139). Elles n'ont pas de porte dans Plus et
 * gardent leur onglet allumé : une action, un endroit.
 */
const INNER: readonly Rubric[] = ["collection"];

/** Une page ouverte depuis la page d'arrivée de son onglet ? */
export function isInner(rubric: Rubric): boolean {
  return INNER.includes(rubric);
}

/** Les rubriques ouvertes d'un onglet. Aucune : l'onglet n'existe pas (sauf la cellule). */
export function rubricsOf<T extends Tab>(tab: T, context: TabsContext): Rubrics[T][];
export function rubricsOf(tab: Tab, context: TabsContext): Rubric[] {
  if (tab !== "more") return shownRubrics(tab, context);
  return doorsOf(context).length === 0 ? [] : ["hub", ...shownRubrics("more", context)];
}

/**
 * Une rubrique est-elle une porte de Plus (ADR 0138) ? Oui, sauf la page d'arrivée d'un onglet et
 * une page intérieure (la collection), qui restent dans leur onglet. Le seul endroit où cela se
 * décide : les portes, l'onglet allumé et les pastilles le lisent ici.
 */
function isDoor(rubric: Rubric): boolean {
  return !isHome(rubric) && !isInner(rubric);
}

/**
 * Les portes de Plus (ADR 0138) : chaque rubrique ouverte qui n'est pas la page d'arrivée de son
 * onglet, dans l'ordre des onglets.
 */
export function doorsOf(context: TabsContext): Rubric[] {
  return TABS.flatMap((tab) => shownRubrics(tab, context).filter(isDoor));
}

function shownRubrics(tab: Tab, { tier, inAlliance }: TabsContext): Rubric[] {
  const map = isVisible("map", tier);
  const rivals = isVisible("rivals", tier);
  switch (tab) {
    case "cell":
      return cellRubrics(tier);
    case "map":
      return open([
        ["chart", map],
        ["rivals", map && rivals],
        ["events", map && isVisible("zoneEvents", tier)],
        ["calendar", map && isVisible("calendar", tier)],
      ]);
    case "heroes":
      return open([
        ["chests", isVisible("heroes", tier)],
        ["collection", isVisible("heroes", tier)],
        ["companion", isVisible("companion", tier)],
        ["stock", isVisible("stock", tier)],
      ]);
    case "stories":
      return rivals ? ["reports", "defense"] : [];
    case "more":
      return [
        ...open([
          ["power", isVisible("ranking", tier)],
          ["gazette", isVisible("gazette", tier)],
          ["species", isVisible("speciesSheet", tier)],
          ["apex", isVisible("apexRace", tier)],
          ["museum", isVisible("museum", tier)],
          ["contest", isVisible("contest", tier)],
        ]),
        ...(isVisible("alliances", tier) && inAlliance ? ALLIANCE_PARTS : []),
      ];
  }
}

/** Les onglets qui existent : la cellule toujours, en premier ; les autres avec leurs rubriques. */
export function tabsOf(context: TabsContext): Tab[] {
  return TABS.filter((tab) => tab === "cell" || rubricsOf(tab, context).length > 0);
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

/** Une rubrique de l'alliance. */
export function isAlliancePart(rubric: Rubric | null): rubric is AlliancePart {
  return ALLIANCE_PARTS.some((part) => part === rubric);
}

/** Un groupe de portes de Plus : le titre (l'onglet d'où vient la page), puis ses portes. */
export interface DoorGroup {
  readonly title: TextKey;
  readonly rubrics: readonly Rubric[];
}

/**
 * Les portes de Plus rangées (ADR 0138) : celles de chaque onglet sous son nom, celles de Plus sous
 * « La saison », les six parties de l'alliance sous « Alliance ». Un groupe vide n'existe pas.
 */
export function doorsByTab(context: TabsContext): DoorGroup[] {
  const groups = TABS.map((tab): DoorGroup => {
    const rubrics = shownRubrics(tab, context).filter((one) => isDoor(one) && !isAlliancePart(one));
    const title: TextKey = tab === "more" ? "doors.season" : `tab.${tab}`;
    return { title, rubrics };
  });
  const alliance = shownRubrics("more", context).filter(isAlliancePart);
  const allianceGroup: DoorGroup = { title: "rub.alliance", rubrics: alliance };
  return [...groups, allianceGroup].filter((group) => group.rubrics.length > 0);
}

/** L'onglet où se range une rubrique (celui de sa page), quel que soit le palier. */
export function tabOfRubric(rubric: Rubric): Tab {
  const everything = { tier: Number.MAX_SAFE_INTEGER, inAlliance: true };
  return TABS.find((tab) => shownRubrics(tab, everything).includes(rubric)) ?? "more";
}

/**
 * L'onglet allumé dans la barre : celui de la page, ou Plus pour une page ouverte par une porte,
 * puisque c'est là qu'elle se trouve (ADR 0138).
 */
export function barTab(place: Place): Tab {
  if (place.rubric === null || !isDoor(place.rubric)) return place.tab;
  return "more";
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

/**
 * Le geste compté quand on ouvre un onglet (règle C-17) : un nom de la liste GESTURES. Les cinq
 * onglets gardent les noms de ceux qu'ils prolongent, pour que les totaux se suivent (ADR 0134) :
 * Héros compte comme Quêtes, Récits comme Rivaux, Plus comme Classement.
 */
const TAB_GESTURES: Readonly<Record<Tab, Gesture>> = {
  cell: "tabCell",
  map: "tabMap",
  heroes: "tabQuests",
  stories: "tabRivals",
  more: "tabRanking",
};

/**
 * Les gestes des onglets et des rubriques d'avant : leurs totaux déjà comptés gardent un nom. La
 * rubrique « Du jour » (`rubQuests`) est rangée dans les Coffres de l'onglet Héros, et l'Équipe
 * (`rubTeam`) en tête de sa page d'arrivée (ADR 0139).
 */
const FORMER_TABS: ReadonlyMap<string, TextKey> = new Map([
  ["tabEvolve", "tab.evolve"],
  ["tabAlliance", "tab.alliance"],
  ["rubQuests", "rub.quests"],
  ["rubTeam", "rub.team"],
]);

/**
 * Le geste compté quand on ouvre une rubrique. La lame n'en a pas : l'ouvrir, c'est ouvrir la
 * cellule, déjà comptée par son onglet.
 */
const RUBRIC_GESTURES: Readonly<Record<Rubric, Gesture | null>> = {
  slide: null,
  hub: null,
  chart: "rubChart",
  events: "rubEvents",
  calendar: "rubCalendar",
  cell: "rubCell",
  troops: "rubTroops",
  genes: "rubGenes",
  companion: "rubCompanion",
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

/**
 * Les fils d'alliance se lisent quand on regarde l'alliance, ou, une fois l'océan ouvert, les
 * rivaux et les récits (ADR 0134).
 */
export function readsFeeds(place: Place, ocean: boolean): boolean {
  if (isAlliancePart(place.rubric)) return true;
  return ocean && (place.rubric === "rivals" || place.tab === "stories");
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

/**
 * Ce qui attend dans chaque onglet : la somme de ce qui attend là où l'onglet mène. Une page
 * d'arrivée ou une page intérieure compte pour son onglet, une porte pour Plus, où elle se trouve
 * (ADR 0138). La Cellule
 * porte en plus le chantier à l'arrêt (« rien ne tourne », QV-02), qui attend sur sa lame.
 */
export function tabsWaiting(
  rubrics: Partial<Record<Rubric, Waiting>>,
  context: TabsContext,
  state?: PlayerState,
): Partial<Record<Tab, Waiting>> {
  const found: Partial<Record<Tab, Waiting>> = {};
  if (state !== undefined && constructionIdleKept(state)) found.cell = IDLE;
  const tabs = tabsOf(context);
  for (const tab of tabs) {
    for (const rubric of rubricsOf(tab, context)) {
      const to = isDoor(rubric) ? "more" : tab;
      const sum = addWaiting(found[to], rubrics[rubric]);
      if (sum !== undefined && tabs.includes(to)) found[to] = sum;
    }
  }
  return found;
}
