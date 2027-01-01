import { boostedWork } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import { useContext, useEffect, useEffectEvent, useState } from "react";
import { isSameObject } from "./orderQueue";
import { OrderRefusals } from "./orderRefusals";

export type BoostRefusal =
  | "boost.refused"
  | "boost.refusedShort"
  | "boost.refusedGone"
  | "boost.refusedGoneResearch"
  | "boost.refusedGoneRank";

const GONE = {
  construction: "boost.refusedGone",
  research: "boost.refusedGoneResearch",
  rankResearch: "boost.refusedGoneRank",
  training: "boost.refusedGone",
} as const satisfies Record<BoostTarget, BoostRefusal>;

export const boostRefusal = (code: string | null): BoostRefusal =>
  code === "noBoost" ? "boost.refusedShort" : "boost.refused";

export function boostWork(state: PlayerState, target: BoostTarget): string | null {
  const work = boostedWork(state, target);
  return work === null ? null : `${work.what}:${String(work.level)}`;
}

const aimedAt = (order: Order, work: string | null): string | null =>
  order.type === "useBoost" && order.through !== undefined
    ? `${order.through.what}:${String(order.through.level)}`
    : work;

interface Told {
  readonly code: string | null;
  readonly work: string | null;
}

function toldHere(
  told: Told | null,
  work: string | null,
  target: BoostTarget,
): BoostRefusal | null {
  if (told === null) return null;
  if (told.work === work) return boostRefusal(told.code);
  return told.code === "nothingToBoost" ? GONE[target] : null;
}

export function useBoostRefused(
  target: BoostTarget,
  work: string | null,
): readonly [BoostRefusal | null, (order: Order, accepted: boolean) => void] {
  const listen = useContext(OrderRefusals);
  const [told, setTold] = useState<Told | null>(null);
  const hear = useEffectEvent((order: Order, code: string | null) => {
    setTold({ code, work: aimedAt(order, work) });
  });
  useEffect(
    () =>
      listen("useBoost", (order, code) => {
        if (!isSameObject(order, { type: "useBoost", target })) return false;
        hear(order, code);
        return true;
      }),
    [listen, target],
  );
  return [
    toldHere(told, work, target),
    (order, accepted) => {
      setTold(accepted ? null : { code: null, work: aimedAt(order, work) });
    },
  ];
}
