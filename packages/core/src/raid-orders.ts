import type { PreyKind } from "@o27/data";
import { spentEnergy } from "./energy";
import { restingMs } from "./expeditions";
import { foeMark } from "./crowd";
import { attackToAvenge } from "./fight-essences";
import { sortieTimes } from "./hunt-orders";
import { partyOf } from "./hunt";
import { missingTroops, troopsLeft } from "./party";
import type { Party } from "./hunt";
import { dropShield, keepsShield } from "./protection";
import { atDeparture, isAlly, raidOffer, reachableRivals, resolveRaid } from "./rivals";
import type { RaidOffer, Rival } from "./rivals";
import { leaderOf } from "./sortie-hero";
import { addSortie, canStrikeSortie, pickSortie, sortieRefused, updateSortie } from "./sorties";
import { foePower } from "./stats";
import { MICRO } from "./types";
import type { GameEvent, OrderErrorCode, PlayerState, Raid } from "./types";
import { countAttack } from "./duels";
import { humanTarget, versusBlock } from "./versus";
import type { HumanTarget, VersusContext } from "./versus";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

function raidFrom(
  state: PlayerState,
  aim: { readonly rival: string; readonly kind: PreyKind; readonly slot: number | null },
  offer: RaidOffer,
  party: Party,
): Raid {
  const human = aim.slot !== null;
  const attackedAt = attackToAvenge(state, aim.rival, human, state.now);
  return {
    type: "raid",
    rival: aim.rival,
    kind: aim.kind,
    power: human ? 0 : foePower(state, offer.guard),
    sugar: human ? 0 : offer.sugar * MICRO,
    bricks: human ? 0 : offer.bricks * MICRO,
    proteins: human ? 0 : offer.proteins * MICRO,
    energy: offer.energy,
    restMs: offer.restMs,
    party: partyOf(party),
    ...sortieTimes(state.now, offer.durationMs),
    outcome: null,
    cancelled: false,
    ...leaderOf(state),
    ...(attackedAt === null ? {} : { avenges: attackedAt }),
    ...(aim.slot === null
      ? atDeparture(state)
      : { versus: aim.slot, foe: foeMark(state, aim.rival, true) }),
  };
}

function humanBlock(
  state: PlayerState,
  rival: Rival,
  context?: VersusContext,
): { readonly target: HumanTarget | null } | { readonly error: OrderErrorCode } {
  if (!rival.human) return { target: null };
  const target = humanTarget(state, rival, context?.opponent);
  if (target === null) return { error: "human" };
  const block = versusBlock(state, target);
  return block === null ? { target } : { error: block };
}

export function sendRaid(
  state: PlayerState,
  rivalId: string,
  party: Party,
  context?: VersusContext,
): Outcome {
  const refused = sortieRefused(state, rivalId);
  if (refused !== null) return { error: refused };
  const rival = reachableRivals(state).find((entry) => entry.id === rivalId);
  if (rival === undefined) return { error: "unknownRival" };
  if (isAlly(state, rival)) return { error: "ally" };
  const human = humanBlock(state, rival, context);
  if ("error" in human) return human;
  if (restingMs(state, rivalId) > 0) return { error: "rivalClosed" };
  if (missingTroops(state, party)) return { error: "noTroops" };
  const offer = raidOffer(state, rival, state.now);
  if (state.energy < offer.energy) return { error: "noEnergy" };
  const slot = human.target?.slot ?? null;
  const raid = raidFrom(state, { rival: rivalId, kind: rival.kind, slot }, offer, party);
  const sent = slot === null ? state : countAttack(state, slot);
  return {
    state: addSortie(
      {
        ...(keepsShield(state, !rival.human) ? sent : dropShield(sent, sent.now)),
        energy: spentEnergy(state, offer.energy),
        troops: troopsLeft(state, party),
        firstRaidDone: true,
      },
      raid,
    ),
    events: [
      {
        type: "raidSent",
        at: state.now,
        rival: rivalId,
        arrivesAt: raid.arrivesAt,
        returnsAt: raid.returnsAt,
      },
    ],
  };
}

export function strikeRaid(state: PlayerState, target?: string): Outcome {
  const raid = pickSortie(state, "raid", target, canStrikeSortie);
  if ("error" in raid) return raid;
  if (raid.outcome !== null) return { error: "tooLate" };
  if (state.now < raid.arrivesAt) return { error: "notFighting" };
  if (raid.versus === undefined) return resolveRaid(state, raid, state.now, true);
  if (raid.struck === true || state.now >= raid.resolveAt) return { error: "tooLate" };
  return { state: updateSortie(state, { ...raid, struck: true }), events: [] };
}
