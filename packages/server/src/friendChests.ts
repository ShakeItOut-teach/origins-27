import { GESTURE_MAX, elementTier } from "@o27/data";
import type { FriendChestGesture } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import { dayOf } from "./community";
import { mustCall } from "./db";
import { COUNT_RULES, readFriendCount } from "./friendCount";
import type { FriendCount } from "./friendCount";
import type { FriendRepository } from "./friends";
import { noteGestures } from "./notes";
import type { NoteDeps } from "./notes";
import type { OrderReply } from "./service";

export const FRIENDS_TIER = elementTier("friends");

export type CountDeps = NoteDeps & { readonly clock: () => number };

type Totals = Readonly<Partial<Record<FriendChestGesture, number>>>;

const present = (totals: Totals): Readonly<Record<string, number>> =>
  Object.fromEntries(
    Object.entries(totals)
      .filter(([, amount]) => amount > 0)
      .map(([name, amount]) => [name, Math.min(amount, GESTURE_MAX)]),
  );

export function noteFriendCount(deps: CountDeps, count: FriendCount): void {
  const totals = present({
    friendCounted: count.friends,
    friendSameAddress: count.sameAddress,
    friendTenth: count.tenth ? 1 : 0,
    friendThirtieth: count.thirtieth ? 1 : 0,
  });
  noteGestures(deps, dayOf(deps.clock()), count.tier, totals);
}

export async function countFriends(
  deps: CountDeps,
  seasonId: number,
  playerId: string,
): Promise<void> {
  try {
    const count = readFriendCount(
      await mustCall(deps.db, "compter_amis", {
        p_saison: seasonId,
        p_joueur: playerId,
        ...COUNT_RULES,
      }),
    );
    if (count !== null) noteFriendCount(deps, count);
  } catch (error) {
    deps.log(error);
  }
}

export async function friendChestsWaiting(
  deps: CountDeps,
  friends: Pick<FriendRepository, "chestsToTake"> | undefined,
): Promise<number | null> {
  try {
    return (await friends?.chestsToTake()) ?? 0;
  } catch (error) {
    deps.log(error);
    return null;
  }
}

export function friendChestMeasure(
  body: unknown,
  reply: OrderReply,
): Readonly<Record<string, number>> {
  if (acceptedOrder(body, reply)?.order.type !== "takeFriendChests") return {};
  const events = reply.status === "done" && reply.outcome.ok ? reply.outcome.events : [];
  const taken = events.filter((event) => event.type === "heroChestsEarned").at(-1);
  return taken === undefined ? {} : present({ friendChestsTaken: taken.count });
}
