import type { Gesture, OrganelleId } from "@o27/data";

export interface SheetShape {
  readonly full: boolean;
  readonly gesture: Gesture;
}

const FULL_HELP: Partial<Record<OrganelleId, Gesture>> = {
  nursery: "foldHelpCentrosome",
  spliceosome: "foldHelpSpliceosome",
};

export function sheetShape(id: OrganelleId, level: number): SheetShape {
  const help = level > 0 ? FULL_HELP[id] : undefined;
  return { full: help !== undefined, gesture: help ?? "legendSheet" };
}
