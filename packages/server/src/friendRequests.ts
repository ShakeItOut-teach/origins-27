import { DAY_MS } from "@o27/core";
import { FRIENDS, SEASON_CLOSING } from "@o27/data";
import type { FriendAskGesture } from "@o27/data";
import { dayOf } from "./community";
import { isCount, isRecord, mustCall, unreadable } from "./db";
import { FRIENDS_TIER } from "./friendChests";
import type { CountDeps } from "./friendChests";
import { faceOf, spotOf } from "./friendFace";
import type { FriendFace, FriendSpot, Row } from "./friendFace";
import { noteGestures } from "./notes";

type Asked = "sent" | "friend" | "full" | "theyAreFull" | "tooYoung" | "limit" | "nobody";
type Answered = "friend" | "refused" | "full" | "theyAreFull" | "none";

export interface FriendRequests {
  readonly requests: readonly (FriendFace & FriendSpot)[] | null;
  readonly sent: readonly number[] | null;
}

interface Asker {
  readonly seasonId: number;
  readonly playerId: string;
  readonly tier: number;
}

const ASKED: ReadonlyMap<unknown, Asked> = new Map([
  ["envoyee", "sent"],
  ["ami", "friend"],
  ["plein", "full"],
  ["autre_plein", "theyAreFull"],
  ["jeune", "tooYoung"],
  ["limite", "limit"],
  ["personne", "nobody"],
]);

const ANSWERED: ReadonlyMap<unknown, Answered> = new Map([
  ["ami", "friend"],
  ["refusee", "refused"],
  ["plein", "full"],
  ["autre_plein", "theyAreFull"],
  ["aucune", "none"],
]);

const GESTURES: ReadonlyMap<Asked | Answered, FriendAskGesture> = new Map([
  ["sent", "friendAskSent"],
  ["friend", "friendAskAccepted"],
  ["refused", "friendAskRefused"],
]);

async function decide<Outcome extends Asked | Answered>(
  deps: CountDeps,
  tier: number,
  name: string,
  args: Row,
  outcomes: ReadonlyMap<unknown, Outcome>,
): Promise<Outcome> {
  const reply = await mustCall(deps.db, name, args);
  const outcome = isRecord(reply) ? outcomes.get(reply.reponse) : undefined;
  if (!isRecord(reply) || outcome === undefined || typeof reply.neuve !== "boolean") {
    throw unreadable(name);
  }
  const gesture = GESTURES.get(outcome);
  if (reply.neuve && gesture !== undefined) {
    noteGestures(deps, dayOf(deps.clock()), tier, { [gesture]: 1 });
  }
  return outcome;
}

export async function askFriend(
  deps: CountDeps,
  asker: Asker | null,
  slot: number,
): Promise<{ readonly asked: Asked | "locked" }> {
  if (asker === null) return { asked: "locked" };
  const args = {
    p_saison: asker.seasonId,
    p_joueur: asker.playerId,
    p_place: slot,
    p_palier: FRIENDS_TIER,
    p_amis: FRIENDS.maxFriends,
    p_demandes: FRIENDS.asksPerWindow,
    p_jours: FRIENDS.askDays,
  };
  return { asked: await decide(deps, asker.tier, "demander_ami", args, ASKED) };
}

export async function answerFriend(
  deps: CountDeps,
  asker: Asker | null,
  slot: number,
  accepted: boolean,
): Promise<{ readonly answered: Answered | "locked" }> {
  if (asker === null) return { answered: "locked" };
  const args = {
    p_saison: asker.seasonId,
    p_joueur: asker.playerId,
    p_place: slot,
    p_accepte: accepted,
    p_amis: FRIENDS.maxFriends,
    p_jours: FRIENDS.askDays,
  };
  return { answered: await decide(deps, asker.tier, "repondre_ami", args, ANSWERED) };
}

const received = (seasonId: number, playerId: string): Row => ({
  p_saison: seasonId,
  p_joueur: playerId,
  p_jours: FRIENDS.askDays,
  p_limite: FRIENDS.asksShown,
});

export async function readFriendRequests(
  deps: CountDeps,
  { seasonId, playerId, tier }: Asker,
): Promise<FriendRequests> {
  const name = "lire_demandes_ami";
  const found = await mustCall(deps.db, name, received(seasonId, playerId));
  if (!isRecord(found)) throw unreadable(name);
  const { recues, envoyees } = found;
  if (!Array.isArray(recues) || !Array.isArray(envoyees) || !envoyees.every(isCount)) {
    throw unreadable(name);
  }
  const requests = recues.map((row: unknown) => {
    if (!isRecord(row) || !isCount(row.place)) throw unreadable(name);
    return { ...faceOf(row), ...spotOf(row, tier) };
  });
  return { requests, sent: envoyees };
}

export async function friendRequestsWaiting(
  deps: CountDeps,
  seasonId: number,
  playerId: string,
): Promise<number | null> {
  const name = "demandes_ami_recues";
  try {
    const waiting = await mustCall(deps.db, name, received(seasonId, playerId));
    if (!isCount(waiting)) throw unreadable(name);
    return waiting;
  } catch (error) {
    deps.log(error);
    return null;
  }
}

export function friendRequestsPurge(now: number): Row {
  return {
    p_avant: new Date(now - FRIENDS.askDays * DAY_MS).toISOString(),
    p_limite: SEASON_CLOSING.purgeBatch,
  };
}
