export type RevealKind = "new" | "star" | "amber" | "cells" | "formed";

interface Gained {
  readonly kind: RevealKind;
  readonly stars: number;
  readonly amber: number;
}

export function isUnlocked({ kind, stars, amber }: Gained): boolean {
  return kind === "new" || (kind === "formed" && stars === 0 && amber === 0);
}
