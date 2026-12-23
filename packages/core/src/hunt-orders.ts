import { BALANCE, TROOP_IDS } from "@o27/data";
import type { PreyKind, TroopId } from "@o27/data";
import { findEvent } from "./events";
import { restingMs } from "./expeditions";
import { partyOf, partySize, resolveHunt } from "./hunt";
import type { Party } from "./hunt";
import { leviathanKind, leviathanOffer, leviathanRefusal } from "./leviathan";
import { findPredator, predatorInReach, predatorOffer } from "./predators";
import { leaderOf } from "./sortie-hero";
import { addSortie, canStrikeSortie, pickSortie, sortieRefusal, sortiesOf } from "./sorties";
import { foePower } from "./stats";
import type { GameEvent, OrderErrorCode, PlayerState } from "./types";
import { preyOffer, visiblePrey } from "./world";
import type { PreyOffer } from "./world";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

export function missingTroops(state: PlayerState, party: Party): boolean {
  return partySize(party) === 0 || TROOP_IDS.some((id) => party[id] > state.troops[id]);
}

export function troopsLeft(state: PlayerState, party: Party): Record<TroopId, number> {
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] -= party[id];
  return troops;
}

export function sortieTimes(now: number, durationMs: number) {
  const windowMs = BALANCE.hunt.strikeWindowSeconds * 1000;
  const arrivesAt = now + Math.floor((durationMs - windowMs) / 2);
  return {
    startedAt: now,
    arrivesAt,
    resolveAt: arrivesAt + windowMs,
    returnsAt: now + durationMs,
  };
}

function withoutGonePredators(state: PlayerState): PlayerState {
  const kept = Object.entries(state.placeReadyAt).filter(
    ([id, readyAt]) => !id.startsWith("p:") || readyAt > state.now,
  );
  return { ...state, placeReadyAt: Object.fromEntries(kept) };
}

interface Quarry {
  readonly prey: string;
  readonly kind: PreyKind;
  readonly offer: PreyOffer;
  readonly taming?: number;
}

function launch(state: PlayerState, quarry: Quarry, party: Party): Outcome {
  const { prey, kind, offer, taming } = quarry;
  if (state.energy < offer.energy) return { error: "noEnergy" };
  const times = sortieTimes(state.now, offer.durationMs);
  return {
    state: addSortie(
      { ...state, energy: state.energy - offer.energy, troops: troopsLeft(state, party) },
      {
        type: "hunt",
        prey,
        kind,
        power: foePower(state, offer.power),
        proteins: taming === undefined ? offer.proteins : 0,
        energy: offer.energy,
        restMs: offer.restMs,
        party: partyOf(party),
        ...times,
        outcome: null,
        cancelled: false,
        ...(taming === undefined ? {} : { taming }),
        ...leaderOf(state),
      },
    ),
    events: [
      {
        type: "huntSent",
        at: state.now,
        prey,
        arrivesAt: times.arrivesAt,
        returnsAt: times.returnsAt,
      },
    ],
  };
}

export function sendHunt(state: PlayerState, preyId: string, party: Party): Outcome {
  const refused = sortieRefusal(state, preyId);
  if (refused !== null) return { error: refused.reason };
  const prey = visiblePrey(state.worldSeed, state.slot).find((entry) => entry.id === preyId);
  if (prey === undefined) return { error: "unknownPrey" };
  if (restingMs(state, preyId) > 0) return { error: "placeResting" };
  if (missingTroops(state, party)) return { error: "noTroops" };
  return launch(state, { prey: preyId, kind: prey.kind, offer: preyOffer(prey, state) }, party);
}

export function huntPredator(
  state: PlayerState,
  predatorId: string,
  party: Party,
  tame = false,
): Outcome {
  const refused = sortieRefusal(state, predatorId);
  if (refused !== null) return { error: refused.reason };
  const predator = findPredator(state.worldSeed, predatorId, state.now);
  if (predator === null) return { error: "unknownPredator" };
  if (!predatorInReach(state, predator)) return { error: "zoneClosed" };
  if (restingMs(state, predatorId) > 0) return { error: "placeResting" };
  if (missingTroops(state, party)) return { error: "noTroops" };
  const quarry = {
    prey: predatorId,
    kind: predator.kind,
    offer: predatorOffer(state, predator, state.now),
    ...(tame ? { taming: predator.level } : {}),
  };
  return launch(withoutGonePredators(state), quarry, party);
}

export function tamePredator(state: PlayerState, predatorId: string, party: Party): Outcome {
  if (state.companion !== null) return { error: "hasCompanion" };
  const taming = sortiesOf(state, "hunt").some(
    (hunt) => hunt.taming !== undefined && !hunt.cancelled && hunt.outcome?.won !== false,
  );
  if (taming) return { error: "alreadyTaming" };
  return huntPredator(state, predatorId, party, true);
}

export function huntLeviathan(state: PlayerState, eventId: string, party: Party): Outcome {
  const refused = sortieRefusal(state, eventId);
  if (refused !== null) return { error: refused.reason };
  const event = findEvent(state.worldSeed, eventId, state.now);
  if (event === null || event.kind !== "leviathan") return { error: "unknownEvent" };
  const hidden = leviathanRefusal(state, event);
  if (hidden !== null) return { error: hidden };
  if (missingTroops(state, party)) return { error: "noTroops" };
  const quarry = {
    prey: eventId,
    kind: leviathanKind(event),
    offer: leviathanOffer(state, event, state.now),
  };
  return launch(withoutGonePredators(state), quarry, party);
}

export function strikeHunt(state: PlayerState, target?: string): Outcome {
  const hunt = pickSortie(state, "hunt", target, canStrikeSortie);
  if ("error" in hunt) return hunt;
  if (hunt.outcome !== null) return { error: "tooLate" };
  if (state.now < hunt.arrivesAt) return { error: "notFighting" };
  return resolveHunt(state, hunt, state.now, true);
}
