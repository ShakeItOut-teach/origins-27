import type { Reveal } from "./heroReveal";

export type RevealLoot = "cells" | "boosts" | "rank" | "guaranteed";

export function revealLoot(reveal: Reveal): RevealLoot[] {
  return [
    ...(reveal.kind === "formed" ? (["cells"] as const) : []),
    ...(reveal.boosts > 0 ? (["boosts"] as const) : []),
    "rank",
    ...(reveal.guaranteed ? (["guaranteed"] as const) : []),
  ];
}
