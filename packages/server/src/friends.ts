import { WORLD_PLACES, createPlayer, friendPlaces, readCrowd, withCrowd } from "@o27/core";
import type { Crowd, FriendPlaces } from "@o27/core";
import { BALANCE, FRIENDS, FriendCodeSchema } from "@o27/data";
import type { FriendArrival } from "@o27/data";
import { isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";

export interface FriendHost {
  readonly world: number;
  readonly slot: number;
}

export interface FriendSeat {
  readonly slot: number;
  readonly arrival: Exclude<FriendArrival, "near" | "far"> | "ocean" | null;
  readonly hostSlot: number | null;
}

export interface FriendRepository {
  readonly findHost: (code: string) => Promise<FriendHost | "away" | null>;
  readonly takeSeat: (code: string, places: FriendPlaces) => Promise<FriendSeat>;
}

export interface FriendBirth {
  readonly slot: number;
  readonly arrival: FriendArrival | null;
  readonly hostSlot: number | null;
}

export interface FriendDeps {
  readonly friends?: FriendRepository;
  readonly crowdOfWorld?: (world: number) => Promise<Crowd | null>;
  readonly newSeed: () => number;
  readonly seasonStart: number;
  readonly worldSeed: number;
  readonly log?: (error: unknown) => void;
}

const NOWHERE: FriendPlaces = { near: [], others: [], guests: [] };

export function friendCodeOf(body: unknown): string | null {
  const parsed = FriendCodeSchema.safeParse(isRecord(body) ? body.ami : null);
  return parsed.success ? parsed.data : null;
}

async function placesNear(deps: FriendDeps, host: FriendHost, now: number): Promise<FriendPlaces> {
  const crowd = (await deps.crowdOfWorld?.(host.world)) ?? readCrowd([]);
  const world = { worldSeed: deps.worldSeed, slot: WORLD_PLACES };
  const visitor = withCrowd(createPlayer(deps.newSeed(), deps.seasonStart, now, world), crowd);
  return friendPlaces(visitor, host.slot, deps.newSeed());
}

export async function birthByLink(
  deps: FriendDeps,
  code: string,
  now: number,
): Promise<FriendBirth | null> {
  if (deps.friends === undefined) return null;
  try {
    const host = await deps.friends.findHost(code);
    if (host === null) return null;
    const places = host === "away" ? NOWHERE : await placesNear(deps, host, now);
    const { slot, arrival, hostSlot } = await deps.friends.takeSeat(code, places);
    if (arrival !== "ocean") return { slot, arrival, hostSlot };
    return { slot, arrival: places.near.includes(slot) ? "near" : "far", hostSlot };
  } catch (error) {
    deps.log?.(error);
    return null;
  }
}

const ARRIVALS: ReadonlyMap<unknown, FriendSeat["arrival"]> = new Map([
  [null, null],
  ["ocean", "ocean"],
  ["invite", "guest"],
  ["plein", "full"],
  ["ailleurs", "elsewhere"],
]);

const isCount = (value: unknown, least: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= least;

function readHost(value: unknown): FriendHost | "away" | null {
  if (value === null) return null;
  if (!isRecord(value)) throw unreadable("lire_hote_ami");
  const { monde: world, place: slot } = value;
  if (world === null && slot === null) return "away";
  if (!isCount(world, 1) || !isCount(slot, 0)) throw unreadable("lire_hote_ami");
  return { world, slot };
}

function readSeat(value: unknown): FriendSeat {
  if (!isRecord(value)) throw unreadable("prendre_place_ami");
  const { place: slot, naissance, hote: hostSlot } = value;
  const arrival = ARRIVALS.get(naissance);
  if (arrival === undefined || !isCount(slot, 0) || (hostSlot !== null && !isCount(hostSlot, 0))) {
    throw unreadable("prendre_place_ami");
  }
  return { slot, arrival, hostSlot };
}

export function friendsOf(db: DbClient, season: number, player: string): FriendRepository {
  return {
    async findHost(code) {
      return readHost(
        await mustCall(db, "lire_hote_ami", { p_saison: season, p_joueur: player, p_code: code }),
      );
    },
    async takeSeat(code, { near, others, guests }) {
      return readSeat(
        await mustCall(db, "prendre_place_ami", {
          p_saison: season,
          p_joueur: player,
          p_taille: BALANCE.world.organisms,
          p_invites: BALANCE.world.guests,
          p_amis: FRIENDS.maxFriends,
          p_code: code,
          p_places: [...near, ...others],
          p_numeros: guests,
        }),
      );
    },
  };
}
