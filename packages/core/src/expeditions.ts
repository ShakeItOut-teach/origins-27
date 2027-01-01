/**
 * Envoyer récolter : dans la goutte ou dans l'océan. Ces règles servent à l'ordre du joueur et
 * à la récolte automatique, qui relance les cellules dès leur retour.
 */
import { BALANCE } from "@o27/data";
import { depositInReach, gatherDrawn, gatherOffer, playerDeposit, playerDeposits } from "./gather";
import { keptEnergy, refundedEnergy, spentEnergy } from "./energy";
import { cellDistance, playerCell } from "./ocean";
import type { Deposit } from "./ocean";
import { harvestRoom } from "./loot";
import { ordinaryCapacity } from "./stats";
import type { ResourceId } from "@o27/data";
import type { Expedition, GameEvent, OrderErrorCode, PlayerState, Step } from "./types";
import {
  addSortie,
  canCancelSortie,
  pickSortie,
  sortieRefused,
  sortiesOf,
  updateSortie,
} from "./sorties";
import { cancelReturnMs, placeOffer, visiblePlaces } from "./world";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

/**
 * Le repos qui reste à une place, une proie, un prédateur ou un rival avant qu'on puisse y
 * retourner, en millisecondes ; 0 s'il est prêt. Le moteur refuse l'ordre tant qu'il reste du
 * repos, et l'écran montre ce même temps.
 */
export function restingMs(state: PlayerState, id: string): number {
  return Math.max(0, (state.placeReadyAt[id] ?? 0) - state.now);
}

export function sendExpedition(state: PlayerState, placeId: string): Outcome {
  const refused = sortieRefused(state, placeId);
  if (refused !== null) return { error: refused };
  const place = visiblePlaces(state.worldSeed, state.slot).find((entry) => entry.id === placeId);
  if (place === undefined) return { error: "unknownPlace" };
  if (restingMs(state, placeId) > 0) return { error: "placeResting" };
  const offer = placeOffer(place, state);
  if (state.energy < offer.energy) return { error: "noEnergy" };
  const returnsAt = state.now + offer.durationMs;
  return {
    state: addSortie(
      { ...state, energy: spentEnergy(state, offer.energy) },
      {
        type: "expedition",
        place: placeId,
        kind: place.kind,
        loot: offer.loot,
        energy: offer.energy,
        restMs: offer.restMs,
        startedAt: state.now,
        returnsAt,
        cancelled: false,
      },
    ),
    events: [{ type: "expeditionSent", at: state.now, place: placeId, returnsAt }],
  };
}

function givenBack(taken: PlayerState["taken"], id: string, drawn: number): PlayerState["taken"] {
  const left = (taken[id] ?? 0) - drawn;
  if (left > 0) return { ...taken, [id]: left };
  return Object.fromEntries(Object.entries(taken).filter(([other]) => other !== id));
}

/** Rappeler la récolte en cours : l'énergie est rendue, le filament rentre à vide. */
export function cancelExpedition(state: PlayerState, target?: string): Outcome {
  const expedition = pickSortie(state, "expedition", target, canCancelSortie);
  if ("error" in expedition) return expedition;
  const returnsAt =
    state.now + cancelReturnMs(expedition.startedAt, expedition.returnsAt, state.now);
  const common = /^[dv]:/.test(expedition.place);
  const drawn = gatherDrawn(state, expedition);
  const taken = common ? givenBack(state.taken, expedition.place, drawn) : state.taken;
  return {
    // L'énergie est rendue tout de suite ; le filament, lui, met un instant à rentrer.
    state: updateSortie(
      { ...state, taken, energy: refundedEnergy(state.energy, expedition.energy) },
      { ...expedition, returnsAt, cancelled: true, plannedReturnsAt: expedition.returnsAt },
    ),
    events: [
      {
        type: "expeditionCancelled",
        at: state.now,
        place: expedition.place,
        returnsAt,
        ...(common && expedition.auto !== true && { drawn }),
      },
    ],
  };
}

/** Récolter un gisement commun : ce que l'on charge n'est plus là pour les autres. */
export function gather(state: PlayerState, depositId: string): Outcome {
  const refused = sortieRefused(state, depositId);
  if (refused !== null) return { error: refused };
  const deposit = playerDeposit(state, depositId, state.now);
  if (deposit === null) return { error: "unknownPlace" };
  if (!depositInReach(state, deposit)) return { error: "zoneClosed" };
  const offer = gatherOffer(state, deposit, state.now);
  if (offer.loot <= 0) return { error: "depleted" };
  if (state.energy < offer.energy) return { error: "noEnergy" };
  const returnsAt = state.now + offer.durationMs;
  // On oublie au passage les gisements disparus : la liste ne grossit pas sans fin.
  const taken: Record<string, number> = {};
  for (const [id, amount] of Object.entries(state.taken)) {
    if (playerDeposit(state, id, state.now) !== null) taken[id] = amount;
  }
  taken[depositId] = (taken[depositId] ?? 0) + offer.drawn;
  return {
    state: addSortie(
      { ...state, energy: spentEnergy(state, offer.energy), taken },
      {
        type: "expedition",
        place: depositId,
        kind: deposit.kind,
        loot: offer.loot,
        energy: offer.energy,
        restMs: 0,
        startedAt: state.now,
        returnsAt,
        cancelled: false,
      },
    ),
    events: [{ type: "expeditionSent", at: state.now, place: depositId, returnsAt }],
  };
}

/**
 * QV-13 : les gisements qui rempliraient au moins `autoMinPercent` d'un chargement d'abord, les
 * presque vides ensuite, chacun dans son ordre d'origine.
 */
export function worthFirst(state: PlayerState, deposits: readonly Deposit[]): Deposit[] {
  const percent = BALANCE.ocean.deposit.autoMinPercent;
  const worth = (deposit: Deposit): boolean =>
    gatherOffer(state, deposit, state.now).drawn * 100 >= deposit.load * percent;
  return [...deposits.filter(worth), ...deposits.filter((deposit) => !worth(deposit))];
}

/**
 * Le besoin le plus fort d'abord (ADR 0099) : la ressource la moins remplie par rapport à sa
 * réserve ordinaire passe devant ; la réserve de départ (ADR 0141) ne change pas ce qui manque. À besoin égal, l'ordre reçu est gardé : le plus proche d'abord dans la
 * goutte ; dans l'océan, le gisement de la dernière récolte, puis le plus proche.
 */
export function byNeed<T>(
  state: PlayerState,
  items: readonly T[],
  resourceOf: (item: T) => ResourceId,
): T[] {
  const filled = (item: T): number => {
    const resource = resourceOf(item);
    return state.resources[resource] / Math.max(1, ordinaryCapacity(state, resource));
  };
  return items
    .map((item, index) => ({ item, index, filled: filled(item) }))
    .sort((one, other) => one.filled - other.filled || one.index - other.index)
    .map((entry) => entry.item);
}

function markAuto(state: PlayerState): PlayerState {
  const trip = sortiesOf(state, "expedition").at(-1);
  return trip === undefined ? state : updateSortie(state, { ...trip, auto: true });
}

export function nearDeposits(state: PlayerState): Deposit[] {
  const home = playerCell(state);
  return playerDeposits(state, state.now)
    .filter((deposit) => depositInReach(state, deposit))
    .sort(
      (one, other) =>
        cellDistance(home, one) - cellDistance(home, other) || (one.id < other.id ? -1 : 1),
    );
}

/**
 * Récolte automatique : les cellules qui rentrent repartent aussitôt, vers ce dont la cellule
 * manque le plus (ADR 0099). Dans l'océan, parmi le gisement de la dernière récolte et les six
 * plus proches, les garnis d'abord ; dans la goutte, parmi les lieux disponibles, le plus proche
 * à besoin égal. Elles ne partent pas si la réserve est pleine, ni sans énergie.
 */
export function autoHarvest(state: PlayerState, last: Pick<Expedition, "place">): Step {
  const nothing: Step = { state, events: [] };
  if (!state.autoHarvest || sortiesOf(state, "expedition").some((trip) => trip.auto === true)) {
    return nothing;
  }
  const kept = Math.min(state.energy, keptEnergy(state, state.now));
  const spare = { ...state, energy: state.energy - kept };
  const tryStart = (outcome: Outcome): Step | null => {
    if ("error" in outcome) return null;
    const { state: sent, events } = outcome;
    return { events, state: markAuto({ ...sent, energy: sent.energy + kept }) };
  };
  if (/^[dv]:/.test(last.place)) {
    const near = nearDeposits(state)
      .filter((deposit) => deposit.id !== last.place)
      .slice(0, 6);
    const same = playerDeposit(state, last.place, state.now);
    const choices = same === null ? near : [same, ...near];
    const needed = byNeed(
      state,
      choices,
      (deposit) => gatherOffer(state, deposit, state.now).resource,
    );
    for (const deposit of worthFirst(state, needed)) {
      const offer = gatherOffer(state, deposit, state.now);
      if (harvestRoom(state, offer.resource) <= 0) continue;
      const started = tryStart(gather(spare, deposit.id));
      if (started !== null) return started;
    }
    return nothing;
  }
  const places = visiblePlaces(state.worldSeed, state.slot);
  for (const place of byNeed(state, places, (entry) => placeOffer(entry).resource)) {
    const offer = placeOffer(place);
    if (harvestRoom(state, offer.resource) <= 0) continue;
    const started = tryStart(sendExpedition(spare, place.id));
    if (started !== null) return started;
  }
  return nothing;
}
