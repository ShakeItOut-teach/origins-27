/**
 * Ce que montre la coupe de l'océan (ADR 0143) : une seule liste de cibles, pour la coupe, son
 * tableau et la fiche. Chaque cible dit qui elle est (le monde, un autre joueur, un allié), sa
 * gravure et son trajet ; tout chiffre vient d'une offre de `core`. La coupe en montre moitié moins
 * que le tableau : les plus proches de chaque sorte (« deux fois plus d'espace, moitié moins
 * d'êtres », prototype v3 validé par le propriétaire).
 */
import {
  cellDistance,
  findPredator,
  gatherOffer,
  isAlly,
  oceanRivals,
  placeOffer,
  playerCell,
  playerDeposit,
  predatorOffer,
  preyOffer,
  raidOffer,
  reachableDeposits,
  reachablePredators,
  restingMs,
  sortieTo,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { Deposit, Place, PlayerState, Predator, Prey, Rival } from "@o27/core";
import type { TextKey } from "@o27/data";
import { translate } from "./text";
import type { Lang } from "./text";

/** Qui est la cible : le monde (PVE), un autre joueur (PVP), un allié. */
export type CutSide = "pve" | "pvp" | "ally";

interface Base {
  readonly id: string;
  readonly side: CutSide;
  /**
   * Le chemin de sa gravure. La carte est montée cachée dès qu'elle est débloquée : ses images
   * sont paresseuses (`loading="lazy"`), si bien qu'aucune n'est demandée tant que la carte reste
   * cachée ; elles arrivent quand on l'ouvre (règle F-15).
   */
  readonly art: string;
  /** L'aller-retour, d'après son offre. */
  readonly durationMs: number;
  /** Le temps avant qu'on puisse y retourner (repos d'un lieu, protection d'un rival) ; 0 sinon. */
  readonly restingMs: number;
}

export type CutTarget = Base &
  (
    | { readonly kind: "place"; readonly place: Place }
    | { readonly kind: "prey"; readonly prey: Prey }
    | { readonly kind: "rival"; readonly rival: Rival }
    | { readonly kind: "predator"; readonly predator: Predator }
    | { readonly kind: "deposit"; readonly deposit: Deposit }
  );

export type CutKind = CutTarget["kind"];

/** Ce qui est débloqué : les proies, l'océan (rivaux et gisements), les prédateurs. */
export interface CutShow {
  readonly prey: boolean;
  readonly world: boolean;
  readonly predators: boolean;
}

/** Combien de chaque sorte, au plus : les plus proches d'abord. */
export interface CutLimits {
  readonly rival: number;
  readonly deposit: number;
  readonly predator: number;
}

/** Sur la coupe : moitié moins d'êtres qu'avant, pour deux fois plus d'espace. */
export const CUT_LIMITS: CutLimits = { rival: 4, deposit: 2, predator: 1 };
/** Dans le tableau : toutes les cibles qu'on peut viser, dans une liste qui reste lisible. */
export const TABLE_LIMITS: CutLimits = { rival: 30, deposit: 6, predator: 3 };

/** Le chemin d'une gravure du monde : une cible, ou le décor d'une zone. */
export const worldArt = (name: string): string => `/monde/${name}.webp`;

export const placeArt = (kind: Place["kind"]): string => worldArt(`place-${kind}`);
export const preyArt = (kind: Prey["kind"]): string => worldArt(`prey-${kind}`);
export const rivalArt = (hue: number): string => worldArt(hue % 2 === 0 ? "rival-a" : "rival-b");
export const depositArt = (kind: Deposit["kind"]): string =>
  kind === "carcass" ? placeArt(kind) : worldArt(`deposit-${kind}`);
export const predatorArt = (level: number): string =>
  worldArt(`predator-${String(Math.min(2, level))}`);

export function sideOf(state: PlayerState, rival: Rival): CutSide {
  if (isAlly(state, rival)) return "ally";
  return rival.human ? "pvp" : "pve";
}

function nearest<T extends { readonly x: number; readonly y: number }>(
  state: PlayerState,
  items: readonly T[],
  count: number,
): T[] {
  const home = playerCell(state);
  return [...items]
    .map((item) => ({ item, far: cellDistance(home, item) }))
    .sort((a, b) => a.far - b.far)
    .slice(0, count)
    .map((entry) => entry.item);
}

const placeTarget = (state: PlayerState, place: Place): CutTarget => ({
  kind: "place",
  place,
  id: place.id,
  side: "pve",
  art: placeArt(place.kind),
  durationMs: placeOffer(place).durationMs,
  restingMs: restingMs(state, place.id),
});

const preyTarget = (state: PlayerState, prey: Prey): CutTarget => ({
  kind: "prey",
  prey,
  id: prey.id,
  side: "pve",
  art: preyArt(prey.kind),
  durationMs: preyOffer(prey, state).durationMs,
  restingMs: restingMs(state, prey.id),
});

const rivalTarget = (state: PlayerState, rival: Rival): CutTarget => ({
  kind: "rival",
  rival,
  id: rival.id,
  side: sideOf(state, rival),
  art: rivalArt(rival.hue),
  durationMs: raidOffer(state, rival, state.now).durationMs,
  restingMs: restingMs(state, rival.id),
});

const depositTarget = (state: PlayerState, deposit: Deposit): CutTarget => ({
  kind: "deposit",
  deposit,
  id: deposit.id,
  side: "pve",
  art: depositArt(deposit.kind),
  durationMs: gatherOffer(state, deposit, state.now).durationMs,
  restingMs: 0,
});

const predatorTarget = (state: PlayerState, predator: Predator): CutTarget => ({
  kind: "predator",
  predator,
  id: predator.id,
  side: "pve",
  art: predatorArt(predator.level),
  durationMs: predatorOffer(state, predator, state.now).durationMs,
  restingMs: restingMs(state, predator.id),
});

function dropTargets(state: PlayerState, show: CutShow): CutTarget[] {
  const found = visiblePlaces(state.worldSeed, state.slot).map((place) =>
    placeTarget(state, place),
  );
  if (!show.prey) return found;
  for (const prey of visiblePrey(state.worldSeed, state.slot)) found.push(preyTarget(state, prey));
  return found;
}

function oceanTargets(state: PlayerState, show: CutShow, limits: CutLimits): CutTarget[] {
  const rivals = [...oceanRivals(state)].sort((a, b) => a.steps - b.steps).slice(0, limits.rival);
  const found = rivals.map((rival) => rivalTarget(state, rival));
  for (const deposit of nearest(state, reachableDeposits(state), limits.deposit)) {
    found.push(depositTarget(state, deposit));
  }
  if (!show.predators) return found;
  for (const predator of nearest(state, reachablePredators(state), limits.predator)) {
    found.push(predatorTarget(state, predator));
  }
  return found;
}

/**
 * Les cibles, de la plus proche à la plus lointaine. Avant l'océan, celles de la goutte (lieux et
 * proies) ; l'océan ouvert, la goutte devient l'océan : ses rivaux, gisements et prédateurs s'y
 * ajoutent (demande du propriétaire, 19/12/2026). Rien de ce qui n'est pas débloqué (règle F-03).
 */
export function cutTargets(state: PlayerState, show: CutShow, limits: CutLimits): CutTarget[] {
  const found = dropTargets(state, show);
  if (show.world) found.push(...oceanTargets(state, show, limits));
  return found.sort((a, b) => a.durationMs - b.durationMs || a.id.localeCompare(b.id));
}

/** Le nom d'une cible, dans la langue du joueur ; un rival garde le sien. */
const PREDATOR_KEYS = [
  { name: "predator.0.name", text: "predator.0.text" },
  { name: "predator.1.name", text: "predator.1.text" },
  { name: "predator.2.name", text: "predator.2.text" },
] as const satisfies readonly { readonly name: TextKey; readonly text: TextKey }[];

/** Le nom et la phrase d'un prédateur : trois sortes, le plus haut niveau garde la dernière. */
export function predatorKeys(level: number): (typeof PREDATOR_KEYS)[number] {
  return PREDATOR_KEYS[Math.max(0, Math.min(PREDATOR_KEYS.length - 1, level))] ?? PREDATOR_KEYS[0];
}

export function targetName(target: CutTarget, lang: Lang): string {
  const t = (key: TextKey): string => translate(lang, key);
  switch (target.kind) {
    case "place":
      return t(`place.${target.place.kind}.name`);
    case "prey":
      return t(`prey.${target.prey.kind}.name`);
    case "rival":
      return target.rival.name;
    case "predator":
      return t(predatorKeys(target.predator.level).name);
    case "deposit":
      return t(`deposit.${target.deposit.kind}.name`);
  }
}

export function targetById(state: PlayerState, show: CutShow, id: string): CutTarget | undefined {
  const byId = <T extends { readonly id: string }>(items: readonly T[]): T | undefined =>
    items.find((item) => item.id === id);
  const place = byId(visiblePlaces(state.worldSeed, state.slot));
  if (place !== undefined) return placeTarget(state, place);
  const prey = show.prey ? byId(visiblePrey(state.worldSeed, state.slot)) : undefined;
  if (prey !== undefined) return preyTarget(state, prey);
  if (!show.world) return undefined;
  const rival = byId(oceanRivals(state));
  if (rival !== undefined) return rivalTarget(state, rival);
  const deposit = byId(reachableDeposits(state));
  if (deposit !== undefined) return depositTarget(state, deposit);
  const predator = show.predators ? byId(reachablePredators(state)) : undefined;
  return predator === undefined ? leftTarget(state, show, id) : predatorTarget(state, predator);
}

function leftTarget(state: PlayerState, show: CutShow, id: string): CutTarget | undefined {
  const sortie = sortieTo(state, id);
  if (sortie?.type === "expedition") {
    const deposit = playerDeposit(state, id, sortie.startedAt);
    return deposit === null ? undefined : depositTarget(state, deposit);
  }
  if (sortie?.type !== "hunt" || !show.predators) return undefined;
  const predator = findPredator(state.worldSeed, id, sortie.startedAt);
  return predator === null ? undefined : predatorTarget(state, predator);
}

/**
 * Les cibles de la coupe : les plus proches de chaque sorte, plus celles où une sortie est en
 * route, cherchées une à une sans plafond, pour qu'un groupe en marche ait toujours sa cible sous
 * les yeux (ADR 0143 point 2), même si d'autres sont venues plus près pendant sa marche.
 */
export function cutShown(state: PlayerState, show: CutShow, aimed: readonly string[]): CutTarget[] {
  const near = cutTargets(state, show, CUT_LIMITS);
  const far = aimed
    .filter((id) => !near.some((target) => target.id === id))
    .map((id) => targetById(state, show, id))
    .filter((target) => target !== undefined);
  if (far.length === 0) return near;
  return [...near, ...far].sort((a, b) => a.durationMs - b.durationMs || a.id.localeCompare(b.id));
}
