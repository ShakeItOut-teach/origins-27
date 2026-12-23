import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { lackPath, storePath } from "./missing";
import type { LackPath, Shortfall, StorePath } from "./missing";

export type BirthPath = StorePath | LackPath | { readonly kind: "wait"; readonly ms: number };

const FIRST: readonly LackPath["kind"][] = ["hunt", "eaten", "build", "idle"];

export function birthPath(
  state: PlayerState,
  cost: Readonly<Record<ResourceId, number>>,
  lacks: readonly Shortfall[],
): BirthPath {
  const store = storePath(state, cost);
  if (store !== null) return store;
  const never = lacks.filter((lack) => lack.waitMs === null).map((lack) => lackPath(state, lack));
  const [path] = FIRST.flatMap((kind) => never.filter((one) => one.kind === kind));
  return path ?? { kind: "wait", ms: Math.max(0, ...lacks.map((lack) => lack.waitMs ?? 0)) };
}
