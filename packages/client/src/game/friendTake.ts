import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import { revealsOf } from "./heroReveal";
import type { Reveal } from "./heroReveal";
import type { GameStore } from "./store";

export interface FriendScene {
  readonly reveals: readonly Reveal[];
  readonly left: number;
}

type Opener = Pick<GameStore, "getState" | "send">;

const arriving = ({ heroes }: PlayerState): boolean => heroes.arrival > 0;

export function openFriendChests({ getState, send }: Opener, count: number): FriendScene | null {
  const before = getState();
  const batch = Math.min(count, before.heroes.chests, HEROES.openAtOnce);
  if (batch < 1 || arriving(before)) return null;
  const opened = send({ type: "openHeroChest", count: batch });
  if (!opened.ok) return null;
  const reveals = revealsOf(opened.events, before);
  return reveals.length === 0 ? null : { reveals, left: count - batch };
}
