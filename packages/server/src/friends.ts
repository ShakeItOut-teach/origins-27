import {
  WORLD_PLACES,
  arrivalBeside,
  createPlayer,
  friendPlaces,
  readCrowd,
  withCrowd,
} from "@o27/core";
import type { Crowd, FriendPlaces, PlayerState } from "@o27/core";
import { BALANCE, FRIENDS, FriendCodeSchema } from "@o27/data";
import type { FriendArrival } from "@o27/data";
import { isCount, isRecord, mustCall, unreadable } from "./db";
import { COUNT_RULES, readFriendCount } from "./friendCount";
import type { FriendCount } from "./friendCount";
import type { DbClient } from "./db";

export interface FriendHost {
  readonly world: number;
  readonly slot: number;
}

export interface FriendSeat {
  readonly slot: number;
  readonly arrival: Exclude<FriendArrival, "near" | "far" | "close"> | "ocean" | null;
  readonly hostSlot: number | null;
  readonly count?: FriendCount | null;
}

export interface FriendRepository {
  readonly findHost: (code: string) => Promise<FriendHost | "away" | null>;
  readonly takeSeat: (code: string | null, places: FriendPlaces) => Promise<FriendSeat>;
  readonly takeSeatUncounted: (code: string | null, places: FriendPlaces) => Promise<FriendSeat>;
  readonly chestsToTake: () => Promise<number>;
}

export interface FriendDeps {
  readonly friends?: FriendRepository;
  readonly crowdOfWorld?: (world: number) => Promise<Crowd | null>;
  readonly newSeed: () => number;
  readonly seasonStart: number;
  readonly worldSeed: number;
  readonly log?: (error: unknown) => void;
  readonly onFriendsCounted?: (count: FriendCount) => void;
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

async function wishOf(
  deps: FriendDeps,
  friends: FriendRepository,
  code: string | null,
  now: number,
): Promise<{ readonly code: string | null; readonly places: FriendPlaces }> {
  const nobody = { code: null, places: NOWHERE };
  if (code === null) return nobody;
  try {
    const host = await friends.findHost(code);
    if (host === null) return nobody;
    return { code, places: host === "away" ? NOWHERE : await placesNear(deps, host, now) };
  } catch (error) {
    deps.log?.(error);
    return nobody;
  }
}

export async function takeBirthSeat(
  deps: FriendDeps,
  code: string | null,
  now: number,
): Promise<FriendSeat | null> {
  const { friends } = deps;
  if (friends === undefined) return null;
  const wish = await wishOf(deps, friends, code, now);
  try {
    const seat = await friends.takeSeat(wish.code, wish.places).catch((error: unknown) => {
      deps.log?.(error);
      return friends.takeSeatUncounted(wish.code, wish.places);
    });
    if (seat.count) deps.onFriendsCounted?.(seat.count);
    return seat;
  } catch (error) {
    deps.log?.(error);
    return null;
  }
}

export function arrivalOf(born: PlayerState, seat: FriendSeat): FriendArrival | null {
  if (seat.arrival !== "ocean") return seat.arrival;
  return seat.hostSlot === null ? null : arrivalBeside(born, seat.hostSlot);
}

const ARRIVALS: ReadonlyMap<unknown, FriendSeat["arrival"]> = new Map([
  [null, null],
  ["ocean", "ocean"],
  ["invite", "guest"],
  ["plein", "full"],
  ["ailleurs", "elsewhere"],
]);

function readHost(value: unknown): FriendHost | "away" | null {
  if (value === null) return null;
  if (!isRecord(value)) throw unreadable("lire_hote_ami");
  const { monde: world, place: slot } = value;
  if (world === null && slot === null) return "away";
  if (!isCount(world) || world < 1 || !isCount(slot)) throw unreadable("lire_hote_ami");
  return { world, slot };
}

function readSeat(value: unknown, source: string): FriendSeat {
  if (!isRecord(value)) throw unreadable(source);
  const { place: slot, naissance, hote: hostSlot, compte: count } = value;
  const arrival = ARRIVALS.get(naissance);
  if (arrival === undefined || !isCount(slot) || (hostSlot !== null && !isCount(hostSlot))) {
    throw unreadable(source);
  }
  return { slot, arrival, hostSlot, count: readFriendCount(count) };
}

export function friendsOf(db: DbClient, season: number, player: string): FriendRepository {
  const birth = (code: string | null, { near, others, guests }: FriendPlaces) => ({
    p_saison: season,
    p_joueur: player,
    p_taille: BALANCE.world.organisms,
    p_invites: BALANCE.world.guests,
    p_amis: FRIENDS.maxFriends,
    p_code: code,
    p_places: [...near, ...others],
    p_numeros: guests,
  });
  return {
    async findHost(code) {
      return readHost(
        await mustCall(db, "lire_hote_ami", { p_saison: season, p_joueur: player, p_code: code }),
      );
    },
    async takeSeat(code, places) {
      const seat = await mustCall(db, "accueillir_joueur", {
        ...birth(code, places),
        p_en_attente: FRIENDS.pendingInvitations,
        ...COUNT_RULES,
      });
      return readSeat(seat, "accueillir_joueur");
    },
    async takeSeatUncounted(code, places) {
      const seat = await mustCall(db, "prendre_place_ami", birth(code, places));
      return readSeat(seat, "prendre_place_ami");
    },
    async chestsToTake() {
      const chests = await mustCall(db, "coffres_ami", { p_joueur: player });
      if (!isCount(chests)) throw unreadable("coffres_ami");
      return chests;
    },
  };
}
