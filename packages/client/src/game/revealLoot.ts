import type { Reveal } from "./heroReveal";

export type RevealLoot = "cells" | "boosts" | "amber" | "rank" | "guaranteed";

export function revealLoot(reveal: Reveal): RevealLoot[] {
  return [
    ...(reveal.kind === "formed" ? (["cells"] as const) : []),
    ...(reveal.boosts > 0 ? (["boosts"] as const) : []),
    ...(reveal.amber > 0 ? (["amber"] as const) : []),
    "rank",
    ...(reveal.guaranteed ? (["guaranteed"] as const) : []),
  ];
}
