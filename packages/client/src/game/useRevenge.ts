import type { PlayerState, Report } from "@o27/core";
import { attackerIn, revengeOffer } from "./revenge";
import type { RevengeOffer } from "./revenge";
import { useFriendRival } from "./useFriendRival";

export function useRevenge(state: PlayerState, report: Report | null): RevengeOffer | null {
  const rival = report === null ? null : attackerIn(state, report);
  const isFriend = useFriendRival(state, rival);
  return rival === null ? null : revengeOffer(state, rival, isFriend);
}
