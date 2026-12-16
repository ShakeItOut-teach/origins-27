/**
 * Où se trouvent, à l'écran, les repères et les endroits des tutos (ADR 0068). Les repères sont
 * les boutons qui portent déjà un `data-testid` : aucun composant n'a besoin de changer pour
 * qu'un tuto le montre.
 */
import type { TutorialMark, TutorialPlace, TutorialStep } from "@o27/data";
import { settlePlace } from "./tabs";
import type { Place, TabsContext } from "./tabs";

const id = (testId: string): string => `[data-testid="${testId}"]`;
const startsWith = (prefix: string): string => `[data-testid^="${prefix}"]`;

/** Le sélecteur de chaque repère. Un repère ajouté à la liste sans sélecteur est refusé. */
export const MARK_SELECTORS: Readonly<Record<TutorialMark, string>> = {
  cell: id("cell"),
  slotFree: `button.slot${startsWith("slot-")}:not(.is-built):not(.is-building)`,
  slotNucleus: id("slot-nucleus"),
  slotRibosome: id("slot-ribosome"),
  slotNursery: id("slot-nursery"),
  // La Paroi mène à la défense (ADR 0125) : visée seulement sur la cellule ouverte, jamais cachée
  // sous un autre onglet, où l'onglet Cellule y ramène.
  slotWall: `.lens:not(.is-aside) ${id("slot-wall")}`,
  sheetAction: id("sheet-action"),
  // Le bandeau d'arrivée en haut de la page où un bâtiment a mené : il ouvre sa fiche.
  arrivalBand: id("building-arrival"),
  cellTab: id("tab-cell"),
  // Le lien du refus « Il vous manque : Plasmide 1 », qui ouvre la fiche de l'organite (ADR 0104).
  missingOrganelle: `button${startsWith("need-")}`,
  // Un gène de la première ligne pas encore touché, dans la fenêtre ou dans la grille : un second
  // toucher le reprendrait (ADR 0112).
  mutation: `button.mutation:not(.is-picked)${startsWith("mutation-")}, button.gene-grid-cell.look-open`,
  mutationTake: id("mutation-take"),
  mutationConfirm: id("mutation-confirm"),
  // La fenêtre fermée, le chemin de la grille des gènes.
  genesRubric: id("rubric-genes"),
  evolveTab: id("tab-evolve"),
  place: `button.place:not(.place-prey)${startsWith("place-")}`,
  prey: `button.place-prey${startsWith("prey-")}`,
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
  worldOpen: id("world-open"),
  deposit: `button.organism-deposit${startsWith("deposit-")}`,
  depositSend: id("deposit-send"),
  migrateOpen: id("migrate-open"),
  predator: `button${startsWith("predator-")}`,
  evolution: `button.research-tree-node${startsWith("evolution-")}`,
  express: startsWith("express-"),
  drill: `button.research-tree-node${startsWith("drill-")}`,
  drillBuy: startsWith("drill-buy-"),
  donate: startsWith("donate-"),
  allianceHelp: `button${id("alliance-help-all")}`,
  crisis: id("crisis-strip"),
  // Le bouton de la crise est rangé dans le repère « Alertes », dans la barre du haut (ADR 0085, ADR 0128).
  alerts: id("rail-alerts"),
};

/** L'onglet et la rubrique de chaque endroit des tutos. */
export const TUTORIAL_PLACE_OF: Readonly<Record<TutorialPlace, Place>> = {
  cell: { tab: "cell", rubric: null },
  map: { tab: "map", rubric: "chart" },
  events: { tab: "map", rubric: "events" },
  calendar: { tab: "map", rubric: "calendar" },
  quests: { tab: "quests", rubric: "quests" },
  contest: { tab: "quests", rubric: "contest" },
  rivals: { tab: "rivals", rubric: "rivals" },
  defense: { tab: "rivals", rubric: "defense" },
  reports: { tab: "rivals", rubric: "reports" },
  ranking: { tab: "ranking", rubric: "power" },
  gazette: { tab: "ranking", rubric: "gazette" },
  species: { tab: "ranking", rubric: "species" },
  apex: { tab: "ranking", rubric: "apex" },
  museum: { tab: "ranking", rubric: "museum" },
  allianceTechs: { tab: "alliance", rubric: "techs" },
  allianceHelp: { tab: "alliance", rubric: "help" },
  researchCell: { tab: "evolve", rubric: "cell" },
  researchTroops: { tab: "evolve", rubric: "troops" },
  researchGenes: { tab: "evolve", rubric: "genes" },
  researchCompanion: { tab: "evolve", rubric: "companion" },
};

/** Est-on à cet endroit ? */
export function isAtPlace(here: Place, place: TutorialPlace): boolean {
  const wanted = TUTORIAL_PLACE_OF[place];
  return here.tab === wanted.tab && (wanted.rubric === null || here.rubric === wanted.rubric);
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
 * Ce que le cadre entoure pour mener à un endroit : l'onglet si l'on n'y est pas, sinon la
 * rubrique.
 */
export function placeSelector(here: Place, place: TutorialPlace): string {
  const wanted = TUTORIAL_PLACE_OF[place];
  if (here.tab !== wanted.tab || wanted.rubric === null) return id(`tab-${wanted.tab}`);
  return id(`rubric-${wanted.rubric}`);
}
