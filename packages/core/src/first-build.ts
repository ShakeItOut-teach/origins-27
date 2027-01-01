import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type { SugarBricks } from "./nucleus-price";
import { MICRO } from "./types";

export function firstPrice(organelle: OrganelleId, toLevel: number): SugarBricks | null {
  const first = BALANCE.organelles[organelle].firstBuild;
  if (first === undefined || toLevel > 1) return null;
  return { sugar: first.cost.sugar * MICRO, bricks: first.cost.bricks * MICRO };
}

export function firstDuration(organelle: OrganelleId, toLevel: number): number | null {
  const first = BALANCE.organelles[organelle].firstBuild;
  return first === undefined || toLevel > 1 ? null : first.seconds * 1000;
}
