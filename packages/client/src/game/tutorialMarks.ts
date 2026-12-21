/**
 * Où se trouvent, à l'écran, les repères et les endroits des tutos (ADR 0068). Les repères sont
 * les boutons qui portent déjà un `data-testid` : aucun composant n'a besoin de changer pour
 * qu'un tuto le montre.
 */
import type { TutorialMark, TutorialPlace, TutorialStep } from "@o27/data";
import { HOMES, isHome, onSlide, settlePlace } from "./tabs";
import type { Place, Tab, TabsContext } from "./tabs";

const id = (testId: string): string => `[data-testid="${testId}"]`;
const startsWith = (prefix: string): string => `[data-testid^="${prefix}"]`;

/** Le sélecteur de chaque repère. Un repère ajouté à la liste sans sélecteur est refusé. */
export const MARK_SELECTORS: Readonly<Record<TutorialMark, string>> = {
  cell: id("cell"),
  // Un bâtiment pas encore bâti, posé sur la lame (ADR 0134).
  slotFree: `button.slide-organelle${startsWith("slot-")}:not(.is-built):not(.is-building)`,
  slotNucleus: id("slot-nucleus"),
  slotRibosome: id("slot-ribosome"),
  slotNursery: id("slot-nursery"),
  // La Paroi mène à la défense (ADR 0125) : visée seulement sur la lame ouverte, jamais cachée
  // sous un autre onglet, où l'onglet Cellule y ramène.
  slotWall: `.slide:not(.is-away) ${id("slot-wall")}`,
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
  // La fenêtre fermée, le chemin de la grille des gènes : sa porte, dans Plus (ADR 0138).
  genesRubric: id("rubric-genes"),
  // Les évolutions et les gènes ont leur porte dans Plus (ADR 0138).
  evolveTab: id("tab-more"),
  // Sur la coupe de l'océan, chaque cible porte sa sorte (ADR 0143) ; sa ligne aussi, dans la
  // vue en tableau.
  place: `button${id("cut-target-place")}, button${id("cut-row-place")}`,
  prey: `button${id("cut-target-prey")}, button${id("cut-row-prey")}`,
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
  // L'océan s'ouvre de lui-même sur la coupe : le tuto fait ouvrir sa légende (ADR 0143).
  worldOpen: `button${id("cut-legend-open")}`,
  // La légende et la remontée n'existent que sur la coupe : en tableau, le chemin y ramène.
  cutBack: `button${id("cut-table-back")}`,
  deposit: `button${id("cut-target-deposit")}, button${id("cut-row-deposit")}`,
  depositSend: id("deposit-send"),
  migrateOpen: `button${id("cut-rise")}`,
  predator: `button${id("cut-target-predator")}, button${id("cut-row-predator")}`,
  evolution: `button.research-tree-node${startsWith("evolution-")}`,
  express: startsWith("express-"),
  drill: `button.research-tree-node${startsWith("drill-")}`,
  drillBuy: startsWith("drill-buy-"),
  donate: startsWith("donate-"),
  allianceHelp: `button${id("alliance-help-all")}`,
  crisis: id("crisis-strip"),
  // Le bouton de la crise est rangé dans le repère « Alertes », dans la barre du haut (ADR 0085, ADR 0128).
  alerts: id("rail-alerts"),
  // « Ouvrir les 10 » : les coffres d’arrivée, dans Héros (ADR 0147).
  heroOpen: id("hero-open-many"),
};

/** L'onglet et la rubrique de chaque endroit des tutos. */
export const TUTORIAL_PLACE_OF: Readonly<Record<TutorialPlace, Place>> = {
  // La cellule : sa lame, la première rubrique de l'onglet quand il en a (ADR 0134).
  cell: { tab: "cell", rubric: null },
  map: { tab: "map", rubric: "chart" },
  events: { tab: "map", rubric: "events" },
  calendar: { tab: "map", rubric: "calendar" },
  quests: { tab: "heroes", rubric: "chests" },
  heroTeam: { tab: "heroes", rubric: "chests" },
  contest: { tab: "more", rubric: "contest" },
  rivals: { tab: "map", rubric: "rivals" },
  defense: { tab: "stories", rubric: "defense" },
  reports: { tab: "stories", rubric: "reports" },
  ranking: { tab: "more", rubric: "power" },
  gazette: { tab: "more", rubric: "gazette" },
  species: { tab: "more", rubric: "species" },
  apex: { tab: "more", rubric: "apex" },
  museum: { tab: "more", rubric: "museum" },
  allianceTechs: { tab: "more", rubric: "techs" },
  allianceHelp: { tab: "more", rubric: "help" },
  researchCell: { tab: "cell", rubric: "cell" },
  researchTroops: { tab: "cell", rubric: "troops" },
  researchGenes: { tab: "cell", rubric: "genes" },
  researchCompanion: { tab: "heroes", rubric: "companion" },
};

/** Est-on à cet endroit ? La cellule, c'est sa lame : une rubrique d'évolution n'en est pas. */
export function isAtPlace(here: Place, place: TutorialPlace): boolean {
  const wanted = TUTORIAL_PLACE_OF[place];
  if (wanted.tab === "cell" && wanted.rubric === null) return onSlide(here);
  return here.tab === wanted.tab && (wanted.rubric === null || here.rubric === wanted.rubric);
}

/** Cet endroit existe-t-il pour ce joueur (onglet ouvert, rubrique ouverte, alliance) ? */
export function canReach(place: TutorialPlace, context: TabsContext): boolean {
  const wanted = TUTORIAL_PLACE_OF[place];
  const shown = settlePlace(wanted, context);
  if (wanted.rubric === null) return shown.tab === wanted.tab;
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
  return steps.flatMap((step) => {
    if (!("at" in step)) return [];
    const wanted = TUTORIAL_PLACE_OF[step.at];
    return [isHome(wanted.rubric ?? HOMES[wanted.tab]) ? wanted.tab : "more"];
  });
}

/**
 * Ce que le cadre entoure pour mener à un endroit (ADR 0138). Une page d'arrivée : son onglet, qui
 * y mène toujours. Une autre rubrique : l'onglet Plus, puis, sur ses portes, la sienne.
 */
export function placeSelector(here: Place, place: TutorialPlace): string {
  const wanted = TUTORIAL_PLACE_OF[place];
  const rubric = wanted.rubric ?? HOMES[wanted.tab];
  if (isHome(rubric)) return id(`tab-${wanted.tab}`);
  return id(here.rubric === "hub" ? `rubric-${rubric}` : "tab-more");
}
