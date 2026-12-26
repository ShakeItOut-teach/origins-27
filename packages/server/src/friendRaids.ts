import { DAY_MS } from "@o27/core";
import { CHEAT, FRIENDS, FRIEND_RAIDED_GESTURE } from "@o27/data";
import { dayOf } from "./community";
import { isCount, isRecord, mustCall, unreadable } from "./db";
import type { CountDeps } from "./friendChests";
import { noteGestures } from "./notes";

interface RaidingFriend {
  readonly id: number;
  readonly name: string | null;
  readonly slot: number;
}

export interface FriendRaidWarning {
  readonly raiding: readonly number[];
  readonly raidedBy: readonly RaidingFriend[];
}

function readRaider(row: unknown): RaidingFriend {
  if (!isRecord(row) || !isCount(row.numero) || !isCount(row.place)) {
    throw unreadable("avertissements_ami");
  }
  const { numero: id, nom: name, place: slot } = row;
  return { id, name: typeof name === "string" ? name : null, slot };
}

function readWarning(value: unknown): FriendRaidWarning | undefined {
  if (value === null) return undefined;
  if (!isRecord(value)) throw unreadable("avertissements_ami");
  const { pilleur: raiding, pille: raidedBy } = value;
  if (!Array.isArray(raiding) || !raiding.every(isCount) || !Array.isArray(raidedBy)) {
    throw unreadable("avertissements_ami");
  }
  return { raiding, raidedBy: raidedBy.map(readRaider) };
}

export async function friendRaidWarning(
  deps: CountDeps,
  seasonId: number,
  playerId: string,
): Promise<FriendRaidWarning | null | undefined> {
  try {
    return readWarning(
      await mustCall(deps.db, "avertissements_ami", {
        p_joueur: playerId,
        p_saison: seasonId,
        p_maintenant: deps.clock(),
        p_fenetre_ms: CHEAT.windowDays * DAY_MS,
        p_pillages: CHEAT.minRaids,
        p_amis: FRIENDS.maxFriends,
      }),
    );
  } catch (error) {
    deps.log(error);
    return null;
  }
}

export async function closeRaidWarning(
  deps: CountDeps,
  seasonId: number,
  playerId: string,
  tier: number,
  friendship: number,
): Promise<void> {
  const closed = await mustCall(deps.db, "voir_avertissement_ami", {
    p_joueur: playerId,
    p_numero: friendship,
    p_saison: seasonId,
  });
  if (closed === true) {
    noteGestures(deps, dayOf(deps.clock()), tier, { [FRIEND_RAIDED_GESTURE]: 1 });
  }
}
