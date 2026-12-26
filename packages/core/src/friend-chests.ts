import { earnHeroChests } from "./hero-chests";
import type { OrderErrorCode, PlayerState, Step } from "./types";

export interface FriendChestContext {
  readonly friendChests?: number;
}

export function takeFriendChests(
  state: PlayerState,
  { friendChests = 0 }: FriendChestContext = {},
): Step | { readonly error: OrderErrorCode } {
  if (!Number.isSafeInteger(friendChests) || friendChests <= 0) return { error: "noChest" };
  return earnHeroChests(state, friendChests, state.now);
}
