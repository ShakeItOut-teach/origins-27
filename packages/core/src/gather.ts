/**
 * Récolter dans l'océan : les gisements ordinaires et ceux que les événements font naître.
 * Les seconds n'existent pour un joueur qu'à partir du palier des événements.
 */
import { BALANCE, PLACE_RESOURCE } from "@o27/data";
import type { ResourceId, ZoneEventKind } from "@o27/data";
import { onLand } from "./apex";
import {
  bloomPercent,
  eventDeposits,
  findDepositEvent,
  findEventDeposit,
  landGainPercent,
  oceanEvents,
} from "./events";
import { othersTaken } from "./crowd";
import { cellDistance, depositLeft, findDeposit, oceanDeposits, playerCell } from "./ocean";
import type { Deposit } from "./ocean";
import { modifierPercent, travelMs } from "./stats";
import type { Expedition, PlayerState } from "./types";

/** Tous les gisements que ce joueur peut voir à cet instant. */
export function playerDeposits(state: PlayerState, at: number): readonly Deposit[] {
  const ordinary = oceanDeposits(state.worldSeed, at, state.seasonStart);
  if (state.tier < BALANCE.events.tier) return ordinary;
  const born = oceanEvents(state.worldSeed, at).flatMap((event) => eventDeposits(event));
  return born.length === 0 ? ordinary : [...ordinary, ...born];
}

/** Un gisement à portée : de votre zone ou d'en dessous. La règle de `gather`. */
export function depositInReach(state: PlayerState, deposit: Deposit): boolean {
  return deposit.zone <= state.zone;
}

/** Les gisements que ce joueur peut récolter maintenant : à portée, et pas encore vidés. */
export function reachableDeposits(state: PlayerState): Deposit[] {
  return playerDeposits(state, state.now).filter(
    (deposit) =>
      depositInReach(state, deposit) &&
      depositLeft(deposit, state.taken, state.now, othersTaken(state, deposit.id)) > 0,
  );
}

/** Retrouve un gisement par son identifiant, pour ce joueur ; `null` s'il n'existe pas ou plus. */
export function playerDeposit(state: PlayerState, id: string, at: number): Deposit | null {
  if (!id.startsWith("v:")) return findDeposit(state.worldSeed, id, at, state.seasonStart);
  if (state.tier < BALANCE.events.tier) return null;
  return findEventDeposit(state.worldSeed, id, at);
}

export interface GatherOffer {
  readonly resource: ResourceId;
  /** Butin rapporté à la maison, en millionièmes d'unité. */
  readonly loot: number;
  /**
   * Ce que la récolte retire du gisement. Sous la mer, c'est le butin ; sur la terre ferme, un
   * gisement né d'un événement rapporte plus qu'il ne perd (ADR 0115, décision 5).
   */
  readonly drawn: number;
  readonly energy: number;
  /** Durée de l'aller-retour. */
  readonly durationMs: number;
  /** Supplément dû à une efflorescence, en pourcentage ; 0 hors de toute efflorescence. */
  readonly bloomPercent: number;
}

/**
 * Ce qu'une récolte dans ce gisement rapporte et coûte, pour ce joueur, à cet instant. Sur la
 * terre ferme, ce qu'un événement apporte compte plus (ADR 0115, décision 5) : un gisement né
 * d'un événement rapporte le multiple de ce qu'il perd ; sur un gisement ordinaire, c'est le
 * supplément de l'efflorescence qui grandit.
 */
export function gatherOffer(state: PlayerState, deposit: Deposit, at: number): GatherOffer {
  const data = BALANCE.ocean.deposit;
  const distance = cellDistance(playerCell(state), deposit);
  const land = landGainPercent(state);
  const born = deposit.id.startsWith("v:");
  const sea = state.tier < BALANCE.events.tier ? 0 : bloomPercent(state.worldSeed, deposit, at);
  const bloom = born ? sea : Math.floor((sea * land) / 100);
  // Appareil de Golgi, évolutions de récolte et efflorescence grossissent le chargement.
  const drawn = Math.min(
    Math.floor((deposit.load * (100 + modifierPercent(state, "gather") + bloom)) / 100),
    depositLeft(deposit, state.taken, at, othersTaken(state, deposit.id)),
  );
  return {
    resource: PLACE_RESOURCE[deposit.kind],
    loot: born ? Math.floor((drawn * land) / 100) : drawn,
    drawn,
    energy: data.energy,
    durationMs: travelMs(
      state,
      Math.max(data.minSeconds, 2 * distance * data.secondsPerCell) * 1000,
    ),
    bloomPercent: bloom,
  };
}

/**
 * Ce qu'une récolte a retiré de son gisement, relu depuis son butin : le butin vaut
 * plancher(retiré × pourcentage / 100), et le pourcentage dépasse 100. Deux retraits différents
 * donnent donc deux butins différents, et le plus petit retrait qui donne ce butin est le bon.
 */
export function drawnFromLoot(loot: number, percent: number): number {
  return percent <= 100 ? loot : Math.ceil((loot * 100) / percent);
}

/**
 * Ce que la récolte qui vient de partir a retiré de son gisement : ce que le serveur note pour
 * les autres humains (ADR 0115, décision 5). Sur la terre ferme, un gisement né d'un événement
 * rapporte plus qu'il ne perd ; ailleurs, le retiré est le butin. À lire juste après l'ordre de
 * récolte : le joueur est alors sur la terre ferme ou non, comme au départ des cellules.
 */
export function gatherDrawn(state: PlayerState, expedition: Expedition): number {
  if (!expedition.place.startsWith("v:")) return expedition.loot;
  return drawnFromLoot(expedition.loot, landGainPercent(state));
}

/** L'événement d'où vient le supplément d'une récolte faite sur la terre ferme. */
export interface LandEventGather {
  readonly kind: ZoneEventKind;
  /** Vrai pour un gisement né de l'événement ; faux pour un gisement ordinaire qu'il couvre. */
  readonly born: boolean;
}

/**
 * D'où vient ce qu'un événement ajoute à une récolte d'APEX, à cet instant : un gisement né
 * d'un événement, ou un gisement ordinaire dans une efflorescence (ADR 0115, décision 5).
 * `null` sous la mer, hors de tout événement, ou pour un gisement disparu. Ce que la mesure de la
 * terre ferme compte (règle C-17) ; aucune règle n'en dépend.
 */
export function landEventGather(
  state: PlayerState,
  place: string,
  at: number,
): LandEventGather | null {
  if (!onLand(state) || state.tier < BALANCE.events.tier) return null;
  if (place.startsWith("v:")) {
    const event = findDepositEvent(state.worldSeed, place, at);
    return event === null ? null : { kind: event.kind, born: true };
  }
  const deposit = playerDeposit(state, place, at);
  if (deposit === null || bloomPercent(state.worldSeed, deposit, at) === 0) return null;
  return { kind: "bloom", born: false };
}
