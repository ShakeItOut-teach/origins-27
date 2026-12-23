import type { Reveal } from "./heroReveal";
import { revealLoot } from "./revealLoot";
import { tokenMs } from "./tokens";

export function lagOf(index: number): number {
  return index / 2;
}

export function restMs(reveal: Reveal): number {
  const lastOut = (count: number): number =>
    tokenMs("--dur-chest") + tokenMs("--dur-press") * lagOf(Math.max(0, count - 1));
  const loot = lastOut(revealLoot(reveal).length);
  if (reveal.kind !== "cells") return loot;
  return Math.max(loot, lastOut(reveal.cells), tokenMs("--dur-appear") + tokenMs("--dur-chest"));
}
