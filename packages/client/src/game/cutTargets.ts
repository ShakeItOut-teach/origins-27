/**
 * Ce que montre la coupe de l'océan (ADR 0143) : une seule liste de cibles, pour la coupe, son
 * tableau et la fiche. Chaque cible dit qui elle est (le monde, un autre joueur, un allié), sa
 * gravure et son trajet ; tout chiffre vient d'une offre de `core`. La coupe en montre moitié moins
 * que le tableau : les plus proches de chaque sorte (« deux fois plus d'espace, moitié moins
 * d'êtres », prototype v3 validé par le propriétaire).
 */
import {
  cellDistance,
  depositLeft,
  gatherOffer,
  isAlly,
  oceanPredators,
  oceanRivals,
  othersTaken,
  placeOffer,
  playerCell,
  playerDeposits,
  predatorOffer,
  preyOffer,
  raidOffer,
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
  /** Le chemin de sa gravure, chargée à part du premier écran (règle F-15). */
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

const art = (name: string): string => `/monde/${name}.webp`;
const rest = (state: PlayerState, id: string): number =>
  Math.max(0, (state.placeReadyAt[id] ?? 0) - state.now);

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

function dropTargets(state: PlayerState, show: CutShow): CutTarget[] {
  const found: CutTarget[] = visiblePlaces(state.worldSeed, state.slot).map((place) => ({
    kind: "place",
    place,
    id: place.id,
    side: "pve",
    art: art(`place-${place.kind}`),
    durationMs: placeOffer(place).durationMs,
    restingMs: rest(state, place.id),
  }));
  if (!show.prey) return found;
  for (const prey of visiblePrey(state.worldSeed, state.slot)) {
    found.push({
      kind: "prey",
      prey,
      id: prey.id,
      side: "pve",
      art: art(`prey-${prey.kind}`),
      durationMs: preyOffer(prey, state).durationMs,
      restingMs: rest(state, prey.id),
    });
  }
  return found;
}

/** Les gisements qu'on peut récolter : de votre zone ou d'en dessous, pas encore vidés. */
export function openDeposits(state: PlayerState): Deposit[] {
  return playerDeposits(state, state.now).filter(
    (deposit) =>
      deposit.zone <= state.zone &&
      depositLeft(deposit, state.taken, state.now, othersTaken(state, deposit.id)) > 0,
  );
}

/** Les prédateurs de votre zone ou d'en dessous. */
export function zonePredators(state: PlayerState): Predator[] {
  return oceanPredators(state.worldSeed, state.now).filter((p) => p.zone <= state.zone);
}

function oceanTargets(state: PlayerState, show: CutShow, limits: CutLimits): CutTarget[] {
  const found: CutTarget[] = [];
  const rivals = [...oceanRivals(state)].sort((a, b) => a.steps - b.steps).slice(0, limits.rival);
  for (const rival of rivals) {
    found.push({
      kind: "rival",
      rival,
      id: rival.id,
      side: sideOf(state, rival),
      art: art(rival.hue % 2 === 0 ? "rival-a" : "rival-b"),
      durationMs: raidOffer(state, rival, state.now).durationMs,
      restingMs: rest(state, rival.id),
    });
  }
  for (const deposit of nearest(state, openDeposits(state), limits.deposit)) {
    found.push({
      kind: "deposit",
      deposit,
      id: deposit.id,
      side: "pve",
      // La carcasse d'un gisement est la même gravure que celle d'un lieu (G-04).
      art: art(deposit.kind === "carcass" ? "place-carcass" : `deposit-${deposit.kind}`),
      durationMs: gatherOffer(state, deposit, state.now).durationMs,
      restingMs: 0,
    });
  }
  if (!show.predators) return found;
  for (const predator of nearest(state, zonePredators(state), limits.predator)) {
    found.push({
      kind: "predator",
      predator,
      id: predator.id,
      side: "pve",
      art: art(`predator-${String(Math.min(2, predator.level))}`),
      durationMs: predatorOffer(state, predator, state.now).durationMs,
      restingMs: rest(state, predator.id),
    });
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

/** Ce qu'on y fait : récolter (lieu, gisement), chasser (proie, prédateur), attaquer (rival). */
export function targetAct(target: CutTarget): "harvest" | "hunt" | "raid" | "ally" {
  if (target.side === "ally") return "ally";
  if (target.kind === "place" || target.kind === "deposit") return "harvest";
  return target.kind === "rival" ? "raid" : "hunt";
}

/**
 * Les cibles de la coupe : les plus proches de chaque sorte, plus celles où une sortie est en
 * route, pour qu'un groupe en marche ait toujours sa cible sous les yeux.
 */
export function cutShown(state: PlayerState, show: CutShow, aimed: readonly string[]): CutTarget[] {
  const near = cutTargets(state, show, CUT_LIMITS);
  const missing = aimed.filter((id) => !near.some((target) => target.id === id));
  if (missing.length === 0) return near;
  const far = cutTargets(state, show, TABLE_LIMITS).filter((target) => missing.includes(target.id));
  return [...near, ...far].sort((a, b) => a.durationMs - b.durationMs || a.id.localeCompare(b.id));
}
