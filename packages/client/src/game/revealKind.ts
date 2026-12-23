export type RevealKind = "new" | "double" | "cells" | "formed";

export function isUnlocked({ kind }: { readonly kind: RevealKind }): boolean {
  return kind === "new" || kind === "formed";
}
