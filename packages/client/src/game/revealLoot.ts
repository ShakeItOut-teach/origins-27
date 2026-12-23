import type { Reveal } from "./heroReveal";

export type RevealLoot = "boosts" | "rank" | "guaranteed";

export function revealLoot(reveal: Reveal): RevealLoot[] {
  return [
    ...(reveal.boosts > 0 ? (["boosts"] as const) : []),
    "rank",
    ...(reveal.guaranteed ? (["guaranteed"] as const) : []),
  ];
}
