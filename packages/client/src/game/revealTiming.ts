import type { Reveal } from "./heroReveal";
import { revealLoot } from "./revealLoot";
import { tokenMs } from "./tokens";

export function lagOf(index: number): number {
  return index / 2;
}

export function lootLagOf(index: number): number {
  return index / 3;
}

export function restMs(reveal: Reveal): number {
  const lastOut = (count: number, lag: (index: number) => number): number =>
    tokenMs("--dur-chest") + tokenMs("--dur-press") * lag(Math.max(0, count - 1));
  const loot = lastOut(revealLoot(reveal).length, lootLagOf);
  if (reveal.kind !== "cells") return loot;
  return Math.max(
    loot,
    lastOut(reveal.cells, lagOf),
    tokenMs("--dur-appear") + tokenMs("--dur-chest"),
  );
}
