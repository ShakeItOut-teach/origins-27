import type { Reveal } from "./heroReveal";

export function isUnlocked(reveal: Reveal): boolean {
  if (reveal.kind === "new") return true;
  return reveal.kind === "formed" && reveal.stars === 0 && reveal.amber === 0;
}
