import { capacity, plannedLevel, upgradeBlock, upkeepRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { producerToBuild, shortfalls } from "./missing";

export type BirthPath =
  | { readonly kind: "store"; readonly build: boolean }
  | { readonly kind: "storeTop"; readonly land: boolean }
  | { readonly kind: "wait"; readonly ms: number }
  | { readonly kind: "build"; readonly organelle: OrganelleId }
  | { readonly kind: "hunt" | "eaten" | "idle" };

export function birthPath(
  state: PlayerState,
  cost: Readonly<Record<ResourceId, number>>,
): BirthPath {
  if (RESOURCE_IDS.some((id) => cost[id] > capacity(state, id))) {
    const block = upgradeBlock(state, "vacuole", plannedLevel(state, "vacuole"));
    return block === "needsLand" || block === "maxLevel"
      ? { kind: "storeTop", land: block === "needsLand" }
      : { kind: "store", build: state.organelles.vacuole === 0 };
  }
  const lacks = shortfalls(state, cost);
  const never = lacks.filter((lack) => lack.waitMs === null).map((lack) => lack.resource);
  if (never.length === 0)
    return { kind: "wait", ms: Math.max(0, ...lacks.map((lack) => lack.waitMs ?? 0)) };
  if (never.includes("proteins")) return { kind: "hunt" };
  if (never.includes("sugar") && upkeepRate(state) > 0) return { kind: "eaten" };
  const organelle = never.map((id) => producerToBuild(state, id)).find((id) => id !== null);
  return organelle === undefined ? { kind: "idle" } : { kind: "build", organelle };
}
