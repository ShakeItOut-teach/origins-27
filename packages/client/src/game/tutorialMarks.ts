/**
 * Où se trouvent, à l'écran, les repères et les endroits des tutos (ADR 0068). Les repères sont
 * les boutons qui portent déjà un `data-testid` : aucun composant n'a besoin de changer pour
 * qu'un tuto le montre.
 */
import type { TutorialMark, TutorialPlace, TutorialStep } from "@o27/data";
import { HOMES, onSlide, settlePlace } from "./tabs";
import type { Place, Tab, TabsContext } from "./tabs";

const id = (testId: string): string => `[data-testid="${testId}"]`;
const startsWith = (prefix: string): string => `[data-testid^="${prefix}"]`;

/** Le sélecteur de chaque repère. Un repère ajouté à la liste sans sélecteur est refusé. */
export const MARK_SELECTORS: Readonly<Record<TutorialMark, string>> = {
  // Un bâtiment pas encore bâti, posé sur la lame (ADR 0134).
  slotFree: `button.slide-organelle${startsWith("slot-")}:not(.is-built):not(.is-building)`,
  slotNucleus: id("slot-nucleus"),
  slotRibosome: id("slot-ribosome"),
  slotNursery: id("slot-nursery"),
  // La Paroi mène à la défense (ADR 0125) : visée seulement sur la lame ouverte, jamais cachée
  // sous un autre onglet, où l'onglet Cellule y ramène.
  slotWall: `.slide:not(.is-away) ${id("slot-wall")}`,
  sheetAction: id("sheet-action"),
  openSheetAction: `.veil ${id("sheet-action")}`,
  cellTab: id("tab-cell"),
  // Le lien du refus « Il vous manque : Plasmide 1 », qui ouvre la fiche de l'organite (ADR 0104).
  missingOrganelle: `button${startsWith("need-")}`,
  mutation: `button.gene-grid-cell.look-open${startsWith("gene-")}`,
  mutationTake: id("mutation-take"),
  mutationConfirm: id("mutation-confirm"),
  genesRubric: id("rubric-genes"),
  evolveTab: id("tab-evolve"),
  place: `button${id("cut-target-place")}:not([data-away]), button${id("cut-row-place")}`,
  prey: `button${id("cut-target-prey")}:not([data-away]), button${id("cut-row-prey")}`,
  placeSend: id("place-send"),
  preySend: id("prey-send"),
  autoHarvest: id("auto-harvest"),
  train: `button${startsWith("train-")}`,
  // Le bouton de la recherche d'un rang, seulement allumé : éteint, l'anneau passe au refus qui
  // nomme l'organite à monter (lot 3).
  rankResearch: `button${id("rank-research-go")}:not(:disabled)`,
  // Le refus du bloc des niveaux, et pas celui de la fiche d'un pouvoir, juste au-dessus.
  rankMissing: `button${startsWith("need-")}:is(.rank-research *)`,
  questClaim: startsWith("claim-"),
  // Jamais un rival qu’on ne peut pas attaquer : un allié, une espèce trop jeune… (`outOfReach`).
  rival: `button.rival:not(.is-out)${startsWith("rival-")}`,
  raidSend: id("rival-raid"),
  spySend: id("rival-spy"),
  nightSet: id("night-set"),
  worldOpen: `button${id("cut-legend-open")}`,
  mapHome: `button${id("cut-you")}`,
  mapTable: `button${id("map-to-table")}`,
  cutBack: `button${id("cut-table-back")}`,
  deposit: `button${id("cut-target-deposit")}:not([data-away]), button${id("cut-row-deposit")}`,
  depositSend: id("deposit-send"),
  migrateOpen: `button${id("cut-rise")}`,
  predator: `button${id("cut-target-predator")}:not([data-away]), button${id("cut-row-predator")}`,
  evolution: `button.research-tree-node${startsWith("evolution-")}`,
  express: startsWith("express-"),
  drill: `button.research-tree-node${startsWith("drill-")}`,
  drillBuy: startsWith("drill-buy-"),
  donate: startsWith("donate-"),
  allianceHelp: `button${id("alliance-help-all")}`,
  crisis: id("crisis-strip"),
  // Le bouton de la crise est rangé dans le repère « Alertes », dans la barre du haut (ADR 0085, ADR 0128).
  alerts: id("rail-alerts"),
  heroOpen: id("hero-open-many"),
  accountOpen: id("account-open"),
  friendsTab: id("account-tab-friends"),
};

export const SHOWN_TOGETHER: ReadonlySet<TutorialMark> = new Set(["rival"]);

/** L'onglet et la rubrique de chaque endroit des tutos. */
export const TUTORIAL_PLACE_OF: Readonly<Record<TutorialPlace, Place>> = {
  cell: { tab: "cell", rubric: "slide" },
  map: { tab: "map", rubric: "chart" },
  events: { tab: "map", rubric: "events" },
  calendar: { tab: "map", rubric: "calendar" },
  quests: { tab: "cell", rubric: "chests" },
  heroTeam: { tab: "cell", rubric: "chests" },
  contest: { tab: "season", rubric: "contest" },
  rivals: { tab: "stories", rubric: "rivals" },
  defense: { tab: "cell", rubric: "defense" },
  reports: { tab: "stories", rubric: "reports" },
  ranking: { tab: "season", rubric: "power" },
  gazette: { tab: "season", rubric: "gazette" },
  species: { tab: "season", rubric: "species" },
  apex: { tab: "season", rubric: "apex" },
  museum: { tab: "season", rubric: "museum" },
  allianceTechs: { tab: "alliance", rubric: "techs" },
  allianceHelp: { tab: "alliance", rubric: "help" },
  researchCell: { tab: "evolve", rubric: "cell" },
  researchTroops: { tab: "evolve", rubric: "troops" },
  researchGenes: { tab: "evolve", rubric: "genes" },
};

const fromRail = (link: string): string =>
  `${id("rail-events")}[aria-expanded="false"], ${id(link)}`;

const RAIL_PATHS: Readonly<Partial<Record<TutorialPlace, string>>> = {
  calendar: fromRail("season-next"),
  events: fromRail("events-open"),
};

const building = (name: string): string =>
  `.slide:not(.is-away) ${id(`slot-${name}`)}, ${id(`table-${name}`)}`;

export const SYMBIOSOME = building("symbiosome");

const HOUSES: Readonly<Partial<Record<TutorialPlace, string>>> = {
  quests: SYMBIOSOME,
  heroTeam: SYMBIOSOME,
  defense: building("wall"),
};

export function isAtPlace(here: Place, place: TutorialPlace): boolean {
  if (place === "cell") return onSlide(here);
  const wanted = TUTORIAL_PLACE_OF[place];
  return here.tab === wanted.tab && here.rubric === wanted.rubric;
}

/** Cet endroit existe-t-il pour ce joueur (onglet ouvert, rubrique ouverte, alliance) ? */
export function canReach(place: TutorialPlace, context: TabsContext): boolean {
  const wanted = TUTORIAL_PLACE_OF[place];
  const shown = settlePlace(wanted, context);
  return shown.tab === wanted.tab && shown.rubric === wanted.rubric;
}

/** Un tuto ne commence que si tous ses endroits existent : sans alliance, pas de tuto d'alliance. */
export function canTeach(steps: readonly TutorialStep[], context: TabsContext): boolean {
  return steps.every((step) => !("at" in step) || canReach(step.at, context));
}

/**
 * Les onglets par où passe un tuto : ceux que son cadre entoure pour mener à ses endroits
 * (`placeSelector`). La barre les montre tant qu'il court, même pas encore visités (ADR 0147).
 */
export function tutorialTabs(steps: readonly TutorialStep[]): Tab[] {
  return steps.flatMap((step) =>
    "at" in step && RAIL_PATHS[step.at] === undefined ? [TUTORIAL_PLACE_OF[step.at].tab] : [],
  );
}

export function placeSelector(here: Place, place: TutorialPlace): string {
  const rail = RAIL_PATHS[place];
  if (rail !== undefined) return rail;
  const { tab, rubric } = TUTORIAL_PLACE_OF[place];
  const toTab = id(`tab-${tab}`);
  const house = HOUSES[place];
  if (house !== undefined) return onSlide(here) ? house : toTab;
  return here.tab !== tab || rubric === HOMES[tab] ? toTab : id(`rubric-${String(rubric)}`);
}
