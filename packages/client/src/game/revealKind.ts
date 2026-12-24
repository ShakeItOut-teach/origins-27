export type RevealKind = "new" | "star" | "amber" | "cells" | "formed";

interface Gained {
  readonly kind: RevealKind;
  readonly stars: number;
  readonly amber: number;
}

export function isUnlocked({ kind, stars, amber }: Gained): boolean {
  return kind === "new" || (kind === "formed" && stars === 0 && amber === 0);
}

export function isToFind(reveal: { readonly kind: RevealKind; readonly known: boolean }): boolean {
  return reveal.kind === "cells" && !reveal.known;
}
