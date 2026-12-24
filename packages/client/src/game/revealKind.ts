export type RevealKind = "new" | "double" | "cells" | "formed";

export function isUnlocked({ kind }: { readonly kind: RevealKind }): boolean {
  return kind === "new" || kind === "formed";
}

export function isToFind(reveal: { readonly kind: RevealKind; readonly known: boolean }): boolean {
  return reveal.kind === "cells" && !reveal.known;
}
