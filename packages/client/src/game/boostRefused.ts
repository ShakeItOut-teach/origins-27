import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import { useContext, useEffect, useEffectEvent, useState } from "react";
import { isSameObject } from "./orderQueue";
import { OrderRefusals } from "./orderRefusals";

export type BoostRefusal = "boost.refused" | "boost.refusedShort";

export const boostRefusal = (code: string | null): BoostRefusal =>
  code === "noBoost" ? "boost.refusedShort" : "boost.refused";

export function boostWork(state: PlayerState, target: BoostTarget): string | null {
  const running = target === "construction" ? state.construction : state.research;
  if (running === null) return null;
  const what = "organelle" in running ? running.organelle : running.evolution;
  return `${what}:${String(running.toLevel)}`;
}

const aimedAt = (order: Order, work: string | null): string | null =>
  order.type === "useBoost" && order.through !== undefined
    ? `${order.through.what}:${String(order.through.level)}`
    : work;

interface Told {
  readonly refusal: BoostRefusal;
  readonly work: string | null;
}

export function useBoostRefused(
  target: BoostTarget,
  work: string | null,
): readonly [BoostRefusal | null, (order: Order, accepted: boolean) => void] {
  const listen = useContext(OrderRefusals);
  const [told, setTold] = useState<Told | null>(null);
  const hear = useEffectEvent((order: Order, code: string | null) => {
    setTold({ refusal: boostRefusal(code), work: aimedAt(order, work) });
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
    told !== null && told.work === work ? told.refusal : null,
    (order, accepted) => {
      setTold(accepted ? null : { refusal: boostRefusal(null), work: aimedAt(order, work) });
    },
  ];
}
