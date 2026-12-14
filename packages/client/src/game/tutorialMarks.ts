/**
 * Où se trouvent, à l'écran, les repères et les endroits des tutos (ADR 0068). Les repères sont
 * les boutons qui portent déjà un `data-testid` : aucun composant n'a besoin de changer pour
 * qu'un tuto le montre.
 */
import { BALANCE, TROOP_IDS, UNLOCKS } from "@o27/data";
import type { TutorialMark, TutorialPlace, TutorialStep, UiElementId } from "@o27/data";
import { pathOf } from "@o27/core";
import { settlePlace } from "./tabs";
import type { Place, TabsContext } from "./tabs";

const id = (testId: string): string => `[data-testid="${testId}"]`;
const startsWith = (prefix: string): string => `[data-testid^="${prefix}"]`;

/**
 * Les cellules filles qui arrivent avec cet élément de la table de déblocage (un rang). Depuis le
 * lot 3, un rang au-delà du premier vient de sa recherche au Réticulum : l'élément désigne le rang
 * que son palier ouvrait (`formerTier`).
 */
export function troopsOf(element: UiElementId): string[] {
  const tier = UNLOCKS.find((unlock) => unlock.ui.includes(element))?.tier;
  const rank = BALANCE.troopRanks.find((entry) => entry.formerTier === tier)?.rank ?? 1;
  // Les troupes des 27 chemins ne viennent pas avec un palier : avec une branche choisie.
  return TROOP_IDS.filter((troop) => {
    const data = BALANCE.troops[troop];
    return data.rank === rank && (rank > 1 || data.tier === tier) && pathOf(troop) === null;
  });
}

/** Les boutons « +1 » des seules cellules de ce rang. */
const trainOf = (element: UiElementId): string =>
  troopsOf(element)
    .map((troop) => `button${id(`train-${troop}`)}`)
    .join(", ");

/** Le sélecteur de chaque repère. Un repère ajouté à la liste sans sélecteur est refusé. */
export const MARK_SELECTORS: Readonly<Record<TutorialMark, string>> = {
  cell: id("cell"),
  slotFree: `button.slot${startsWith("slot-")}:not(.is-built):not(.is-building)`,
  slotNucleus: id("slot-nucleus"),
  slotRibosome: id("slot-ribosome"),
  slotNursery: id("slot-nursery"),
  slotWall: id("slot-wall"),
  sheetAction: id("sheet-action"),
  // Le lien du refus « Il vous manque : Plasmide 1 », qui ouvre la fiche de l'organite (ADR 0104).
  missingOrganelle: `button${startsWith("need-")}`,
  mutation: `button.mutation${startsWith("mutation-")}`,
  mutationConfirm: id("mutation-confirm"),
  place: `button.place:not(.place-prey)${startsWith("place-")}`,
  prey: `button.place-prey${startsWith("prey-")}`,
  placeSend: id("place-send"),
  preySend: id("prey-send"),
  autoHarvest: id("auto-harvest"),
  train: `button${startsWith("train-")}`,
  trainRankTwo: trainOf("rank2Troops"),
  trainRankThree: trainOf("higherRanks"),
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
  // Le bouton de la crise est rangé dans le repère « Alertes », à gauche (ADR 0085).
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
